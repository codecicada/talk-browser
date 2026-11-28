<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Controller;

use OCA\TalkContentBrowser\Controller\OgMetaController;
use OCA\TalkContentBrowser\Service\SafeHttpFetcher;
use OCA\TalkContentBrowser\Tests\Support\CountingStream;
use OCA\TalkContentBrowser\Tests\Support\FakeHttp;
use OCA\TalkContentBrowser\Tests\Support\ProxyHarness;
use OCP\AppFramework\Http\JSONResponse;
use PHPUnit\Framework\TestCase;

/**
 * OgMetaController::proxy() end to end over a scripted HTTP world.
 * Hosts use the reserved .example TLD so nothing can reach a real server.
 */
class OgMetaProxyTest extends TestCase
{
    private const MIB = 1024 * 1024;

    private FakeHttp $http;

    protected function setUp(): void
    {
        $this->http = new FakeHttp();
        $this->http->dns = [
            'site.example' => ['93.184.216.34'],
            'evil.example' => ['93.184.216.36'],
        ];
    }

    private function proxy(string $url): JSONResponse
    {
        $validator = $this->http->validator();
        $controller = new OgMetaController(
            ProxyHarness::request($url),
            ProxyHarness::appDataFactory(),
            $validator,
            new SafeHttpFetcher($this->http->clientService(), $validator),
        );
        return $controller->proxy();
    }

    public function testReturnsOgTitleAndDescription(): void
    {
        $html = '<html><head><meta property="og:title" content="Hello">'
            . '<meta property="og:description" content="World"></head></html>';
        $this->http->on('https://site.example/post', FakeHttp::response(200, $html, ['Content-Type' => 'text/html']));

        $response = $this->proxy('https://site.example/post');

        $this->assertSame(['title' => 'Hello', 'description' => 'World'], $response->getData());
        $this->assertSame(['https://site.example/post'], $this->http->requestedUrls());
    }

    public function testRedirectToMetadataEndpointReturnsNulls(): void
    {
        $this->http->on('https://evil.example/', FakeHttp::redirect('http://169.254.169.254/latest/meta-data/', 301));

        $response = $this->proxy('https://evil.example/');

        $this->assertSame(['title' => null, 'description' => null], $response->getData());
        $this->assertSame(['https://evil.example/'], $this->http->requestedUrls());
    }

    public function testLargePageIsReadOnlyUpToLimit(): void
    {
        $html = '<html><head><meta property="og:title" content="Early title"></head><body>'
            . str_repeat('a', 3 * self::MIB) . '</body></html>';
        [$fp, $id] = CountingStream::open($html);
        $this->http->on('https://site.example/huge', FakeHttp::streamResponse(200, $fp, ['Content-Type' => 'text/html']));

        $response = $this->proxy('https://site.example/huge');

        $this->assertSame('Early title', $response->getData()['title']);
        $this->assertSame(['https://site.example/huge'], $this->http->requestedUrls());
        $this->assertLessThanOrEqual(2 * self::MIB + 1 + 8192, CountingStream::bytesRead($id));
    }
}
