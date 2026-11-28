<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Service;

use OCA\TalkContentBrowser\Service\SafeHttpFetcher;
use OCA\TalkContentBrowser\Tests\Support\CountingStream;
use OCA\TalkContentBrowser\Tests\Support\FakeHttp;
use PHPUnit\Framework\TestCase;

class SafeHttpFetcherTest extends TestCase
{
    private const MIB = 1024 * 1024;

    private FakeHttp $http;

    protected function setUp(): void
    {
        $this->http = new FakeHttp();
        $this->http->dns = [
            'example.com' => ['93.184.216.34'],
            'cdn.example.com' => ['93.184.216.35'],
            'evil.example' => ['93.184.216.36'],
        ];
    }

    private function fetcher(): SafeHttpFetcher
    {
        return new SafeHttpFetcher($this->http->clientService(), $this->http->validator());
    }

    private function fetch(string $url, int $maxBytes = self::MIB): ?array
    {
        return $this->fetcher()->fetch($url, ['Accept' => 'text/html'], $maxBytes);
    }

    // ─── Redirect validation ─────────────────────────────────────────────────

    public function testRedirectToLoopbackIsNotRequested(): void
    {
        $this->http->on('https://evil.example/', FakeHttp::redirect('http://127.0.0.1/'));

        $this->assertNull($this->fetch('https://evil.example/'));
        $this->assertSame(['https://evil.example/'], $this->http->requestedUrls());
    }

    public function testRedirectToMetadataEndpointIsNotRequested(): void
    {
        $this->http->on('https://evil.example/', FakeHttp::redirect('http://169.254.169.254/latest/meta-data/', 301));

        $this->assertNull($this->fetch('https://evil.example/'));
        $this->assertNotContains('http://169.254.169.254/latest/meta-data/', $this->http->requestedUrls());
    }

    public function testRedirectToHostnameResolvingPrivateIsNotRequested(): void
    {
        $this->http->dns['intranet.example'] = ['192.168.1.1'];
        $this->http->on('https://evil.example/', FakeHttp::redirect('http://intranet.example/admin'));

        $this->assertNull($this->fetch('https://evil.example/'));
        $this->assertCount(1, $this->http->requests);
    }

    public function testRedirectToNonHttpSchemeIsNotFollowed(): void
    {
        $this->http->on('https://evil.example/', FakeHttp::redirect('file:///etc/passwd'));

        $this->assertNull($this->fetch('https://evil.example/'));
        $this->assertCount(1, $this->http->requests);
    }

    public function testInitialPrivateUrlIsNotRequested(): void
    {
        $this->assertNull($this->fetch('http://10.0.0.1/'));
        $this->assertSame([], $this->http->requests);
    }

    public function testRelativeLocationIsResolvedAgainstIssuingUrl(): void
    {
        $this->http
            ->on('https://example.com/a/b', FakeHttp::redirect('/next'))
            ->on('https://example.com/next', FakeHttp::redirect('later?x=1'))
            ->on('https://example.com/later?x=1', FakeHttp::response(200, 'done', ['Content-Type' => 'text/html']));

        $result = $this->fetch('https://example.com/a/b');

        $this->assertSame('done', $result['body']);
        $this->assertSame(
            ['https://example.com/a/b', 'https://example.com/next', 'https://example.com/later?x=1'],
            $this->http->requestedUrls(),
        );
    }

    public function testProtocolRelativeLocationKeepsScheme(): void
    {
        $this->http
            ->on('https://example.com/', FakeHttp::redirect('//cdn.example.com/page'))
            ->on('https://cdn.example.com/page', FakeHttp::response(200, 'ok'));

        $this->assertSame('ok', $this->fetch('https://example.com/')['body']);
    }

    public function testPublicToPublicRedirectIsFollowed(): void
    {
        $this->http
            ->on('https://example.com/', FakeHttp::redirect('https://cdn.example.com/final', 301))
            ->on('https://cdn.example.com/final', FakeHttp::response(200, '<html>final</html>', ['Content-Type' => 'text/html; charset=utf-8']));

        $result = $this->fetch('https://example.com/');

        $this->assertSame('<html>final</html>', $result['body']);
        $this->assertSame('text/html; charset=utf-8', $result['contentType']);
        $this->assertFalse($result['exceeded']);
    }

    public function testFiveRedirectsAreFollowed(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->http->on("https://example.com/$i", FakeHttp::redirect('/' . ($i + 1)));
        }
        $this->http->on('https://example.com/5', FakeHttp::response(200, 'end'));

        $this->assertSame('end', $this->fetch('https://example.com/0')['body']);
    }

    public function testSixthRedirectFails(): void
    {
        for ($i = 0; $i < 6; $i++) {
            $this->http->on("https://example.com/$i", FakeHttp::redirect('/' . ($i + 1)));
        }
        $this->http->on('https://example.com/6', FakeHttp::response(200, 'too far'));

        $this->assertNull($this->fetch('https://example.com/0'));
        $this->assertNotContains('https://example.com/6', $this->http->requestedUrls());
    }

    // ─── Failure modes ───────────────────────────────────────────────────────

    public function testNotFoundFails(): void
    {
        $this->http->on('https://example.com/', FakeHttp::response(404, 'missing'));
        $this->assertNull($this->fetch('https://example.com/'));
    }

    public function testRedirectWithoutLocationFails(): void
    {
        $this->http->on('https://example.com/', FakeHttp::response(302));
        $this->assertNull($this->fetch('https://example.com/'));
    }

    public function testClientExceptionFails(): void
    {
        $this->http->on('https://example.com/', new \RuntimeException('connection refused'));
        $this->assertNull($this->fetch('https://example.com/'));
    }

    // ─── Content type and body limits ────────────────────────────────────────

    public function testContentTypeComesFromFinalResponseOnly(): void
    {
        $this->http
            ->on('https://evil.example/img', FakeHttp::redirect('https://cdn.example.com/img.svg', 302, ['Content-Type' => 'image/png']))
            ->on('https://cdn.example.com/img.svg', FakeHttp::response(200, '<svg/>', ['Content-Type' => 'image/svg+xml']));

        $this->assertSame('image/svg+xml', $this->fetch('https://evil.example/img')['contentType']);
    }

    public function testOversizedBodyStopsReadingAtLimitPlusOne(): void
    {
        [$fp, $id] = CountingStream::open(str_repeat('x', 6 * self::MIB));
        $this->http->on('https://example.com/big', FakeHttp::streamResponse(200, $fp, ['Content-Type' => 'image/png']));

        $result = $this->fetch('https://example.com/big', 5 * self::MIB);

        $this->assertTrue($result['exceeded']);
        $this->assertSame(5 * self::MIB, strlen($result['body']));
        // Limit + 1 byte, plus at most one 8 KiB PHP stream read-ahead buffer.
        $this->assertLessThanOrEqual(5 * self::MIB + 1 + 8192, CountingStream::bytesRead($id));
    }

    public function testBodyExactlyAtLimitIsNotExceeded(): void
    {
        [$fp] = CountingStream::open(str_repeat('x', 5 * self::MIB));
        $this->http->on('https://example.com/edge', FakeHttp::streamResponse(200, $fp));

        $result = $this->fetch('https://example.com/edge', 5 * self::MIB);

        $this->assertFalse($result['exceeded']);
        $this->assertSame(5 * self::MIB, strlen($result['body']));
    }

    public function testStringBodyIsAlsoCapped(): void
    {
        // Defensive: a client that ignores 'stream' and returns a string.
        $response = new class implements \OCP\Http\Client\IResponse {
            public function getBody() { return 'abcdef'; }
            public function getStatusCode(): int { return 200; }
            public function getHeader(string $key): string { return ''; }
            public function getHeaders(): array { return []; }
        };
        $this->http->on('https://example.com/', $response);

        $result = $this->fetch('https://example.com/', 4);

        $this->assertSame('abcd', $result['body']);
        $this->assertTrue($result['exceeded']);
    }

    // ─── Request options ─────────────────────────────────────────────────────

    public function testEveryRequestDisablesClientRedirectsAndStreams(): void
    {
        $this->http
            ->on('https://example.com/', FakeHttp::redirect('https://cdn.example.com/'))
            ->on('https://cdn.example.com/', FakeHttp::response(200, 'ok'));

        $this->fetch('https://example.com/');

        $this->assertCount(2, $this->http->requests);
        foreach ($this->http->requests as [, $options]) {
            $this->assertFalse($options['allow_redirects']);
            $this->assertFalse($options['http_errors']);
            $this->assertTrue($options['stream']);
            $this->assertSame(['Accept' => 'text/html'], $options['headers']);
            $this->assertArrayHasKey('timeout', $options);
        }
    }
}
