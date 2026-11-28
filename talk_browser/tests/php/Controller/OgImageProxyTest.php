<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Controller;

use OCA\TalkContentBrowser\Controller\OgImageController;
use OCA\TalkContentBrowser\Service\SafeHttpFetcher;
use OCA\TalkContentBrowser\Tests\Support\CountingStream;
use OCA\TalkContentBrowser\Tests\Support\FakeHttp;
use OCA\TalkContentBrowser\Tests\Support\ProxyHarness;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\Response;
use PHPUnit\Framework\TestCase;

/**
 * OgImageController::proxy() end to end over a scripted HTTP world.
 * Hosts use the reserved .example TLD so nothing can reach a real server.
 */
class OgImageProxyTest extends TestCase
{
    private const MIB = 1024 * 1024;

    private FakeHttp $http;

    protected function setUp(): void
    {
        $this->http = new FakeHttp();
        $this->http->dns = [
            'site.example' => ['93.184.216.34'],
            'cdn.example'  => ['93.184.216.35'],
            'evil.example' => ['93.184.216.36'],
        ];
    }

    private function proxy(string $url): Response
    {
        $validator = $this->http->validator();
        $controller = new OgImageController(
            ProxyHarness::request($url),
            ProxyHarness::appDataFactory(),
            $validator,
            new SafeHttpFetcher($this->http->clientService(), $validator),
        );
        return $controller->proxy();
    }

    private function page(string $imageUrl): string
    {
        return '<html><head><meta property="og:image" content="' . $imageUrl . '"></head></html>';
    }

    public function testServesOgImageWithSecurityHeaders(): void
    {
        $this->http
            ->on('https://site.example/post', FakeHttp::response(200, $this->page('https://cdn.example/a.png'), ['Content-Type' => 'text/html']))
            ->on('https://cdn.example/a.png', FakeHttp::response(200, 'PNGDATA', ['Content-Type' => 'image/png']));

        $response = $this->proxy('https://site.example/post');

        $this->assertInstanceOf(DataDisplayResponse::class, $response);
        $this->assertSame(200, $response->getStatus());
        $this->assertSame('PNGDATA', $response->getData());
        $this->assertSame('image/png', $response->getHeaders()['Content-Type']);
        $this->assertSame(['https://site.example/post', 'https://cdn.example/a.png'], $this->http->requestedUrls());
    }

    public function testPageRedirectToLoopbackIsBlocked(): void
    {
        $this->http->on('https://evil.example/', FakeHttp::redirect('http://127.0.0.1/'));

        $response = $this->proxy('https://evil.example/');

        $this->assertSame(204, $response->getStatus());
        $this->assertSame(['https://evil.example/'], $this->http->requestedUrls());
    }

    public function testOgImageRedirectToPrivateAddressIsBlocked(): void
    {
        $this->http
            ->on('https://site.example/post', FakeHttp::response(200, $this->page('https://evil.example/img.png')))
            ->on('https://evil.example/img.png', FakeHttp::redirect('http://10.0.0.5/img.png'));

        $response = $this->proxy('https://site.example/post');

        $this->assertSame(204, $response->getStatus());
        $this->assertSame(['https://site.example/post', 'https://evil.example/img.png'], $this->http->requestedUrls());
    }

    public function testSvgBehindRedirectDeclaringPngIsRejected(): void
    {
        $this->http
            ->on('https://site.example/post', FakeHttp::response(200, $this->page('https://evil.example/img')))
            ->on('https://evil.example/img', FakeHttp::redirect('https://cdn.example/x.svg', 302, ['Content-Type' => 'image/png']))
            ->on('https://cdn.example/x.svg', FakeHttp::response(200, '<svg onload="alert(1)"/>', ['Content-Type' => 'image/svg+xml']));

        $response = $this->proxy('https://site.example/post');

        $this->assertSame(204, $response->getStatus());
        $this->assertContains('https://cdn.example/x.svg', $this->http->requestedUrls());
    }

    public function testOversizedImageIsRejectedWithoutFullRead(): void
    {
        [$fp, $id] = CountingStream::open(str_repeat('x', 6 * self::MIB));
        $this->http
            ->on('https://site.example/post', FakeHttp::response(200, $this->page('https://cdn.example/big.png')))
            ->on('https://cdn.example/big.png', FakeHttp::streamResponse(200, $fp, ['Content-Type' => 'image/png']));

        $response = $this->proxy('https://site.example/post');

        $this->assertSame(204, $response->getStatus());
        $this->assertContains('https://cdn.example/big.png', $this->http->requestedUrls());
        $this->assertLessThanOrEqual(5 * self::MIB + 1 + 8192, CountingStream::bytesRead($id));
    }

    public function testImageExactlyAtLimitIsServed(): void
    {
        [$fp] = CountingStream::open(str_repeat('x', 5 * self::MIB));
        $this->http
            ->on('https://site.example/post', FakeHttp::response(200, $this->page('https://cdn.example/edge.png')))
            ->on('https://cdn.example/edge.png', FakeHttp::streamResponse(200, $fp, ['Content-Type' => 'image/png']));

        $response = $this->proxy('https://site.example/post');

        $this->assertSame(200, $response->getStatus());
        $this->assertSame(5 * self::MIB, strlen($response->getData()));
        $headers = $response->getHeaders();
        $this->assertSame("default-src 'none'", $headers['Content-Security-Policy']);
        $this->assertSame('nosniff', $headers['X-Content-Type-Options']);
        $this->assertSame('inline; filename="og-image"', $headers['Content-Disposition']);
    }

    public function testOgImageTagBeyondHtmlLimitIsIgnored(): void
    {
        $html = '<html><body>' . str_repeat('a', 2 * self::MIB + 10)
            . '<meta property="og:image" content="https://cdn.example/late.png"></body></html>';
        $this->http
            ->on('https://site.example/huge', FakeHttp::response(200, $html, ['Content-Type' => 'text/html']))
            ->on('https://cdn.example/late.png', FakeHttp::response(200, 'PNG', ['Content-Type' => 'image/png']));

        $response = $this->proxy('https://site.example/huge');

        $this->assertSame(204, $response->getStatus());
        $this->assertSame(['https://site.example/huge'], $this->http->requestedUrls());
    }

    public function testRedirectedPageResolvesRelativeOgImageAgainstOriginalUrl(): void
    {
        // Behaviour kept from before: a relative og:image resolves against the URL the user shared.
        $this->http
            ->on('https://site.example/short', FakeHttp::redirect('https://site.example/long/article'))
            ->on('https://site.example/long/article', FakeHttp::response(200, $this->page('/img/a.jpg')))
            ->on('https://site.example/img/a.jpg', FakeHttp::response(200, 'JPG', ['Content-Type' => 'image/jpeg']));

        $response = $this->proxy('https://site.example/short');

        $this->assertSame(200, $response->getStatus());
        $this->assertSame('image/jpeg', $response->getHeaders()['Content-Type']);
    }
}
