<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Support;

use OCA\TalkContentBrowser\Service\DnsResolver;
use OCA\TalkContentBrowser\Service\UrlValidator;
use OCP\Http\Client\IClient;
use OCP\Http\Client\IClientService;
use OCP\Http\Client\IResponse;

/**
 * A scripted HTTP world for tests: maps URLs to canned responses and DNS
 * names to IPs, and records every URL actually requested.
 */
class FakeHttp
{
    /** @var array<string, IResponse|\Throwable> */
    private array $routes = [];
    /** @var list<array{string, array}> */
    public array $requests = [];
    /** @var array<string, string[]> */
    public array $dns = [];

    public function on(string $url, IResponse|\Throwable $response): self
    {
        $this->routes[$url] = $response;
        return $this;
    }

    /** @param array<string, string> $headers */
    public static function response(int $status, string $body = '', array $headers = []): IResponse
    {
        [$fp] = CountingStream::open($body);
        return self::streamResponse($status, $fp, $headers);
    }

    /**
     * @param resource $fp
     * @param array<string, string> $headers
     */
    public static function streamResponse(int $status, $fp, array $headers = []): IResponse
    {
        return new class($status, $fp, $headers) implements IResponse {
            /** @param resource $fp */
            public function __construct(private int $status, private $fp, private array $headers) {}

            public function getBody()
            {
                return $this->fp;
            }

            public function getStatusCode(): int
            {
                return $this->status;
            }

            public function getHeader(string $key): string
            {
                foreach ($this->headers as $name => $value) {
                    if (strcasecmp($name, $key) === 0) {
                        return $value;
                    }
                }
                return '';
            }

            public function getHeaders(): array
            {
                return array_map(fn ($v) => [$v], $this->headers);
            }
        };
    }

    public static function redirect(string $location, int $status = 302, array $headers = []): IResponse
    {
        return self::response($status, '', ['Location' => $location] + $headers);
    }

    public function clientService(): IClientService
    {
        $fake = $this;
        $client = new class($fake) implements IClient {
            public function __construct(private FakeHttp $fake) {}

            public function get(string $uri, array $options = []): IResponse
            {
                $this->fake->requests[] = [$uri, $options];
                $r = $this->fake->route($uri);
                if ($r instanceof \Throwable) {
                    throw $r;
                }
                return $r;
            }
        };

        return new class($client) implements IClientService {
            public function __construct(private IClient $client) {}

            public function newClient(): IClient
            {
                return $this->client;
            }
        };
    }

    public function route(string $uri): IResponse|\Throwable
    {
        return $this->routes[$uri] ?? new \RuntimeException("Unrouted request: $uri");
    }

    public function validator(): UrlValidator
    {
        $dns = &$this->dns;
        return new UrlValidator(new class($dns) extends DnsResolver {
            /** @param array<string, string[]> $dns */
            public function __construct(private array &$dns) {}

            public function resolve(string $host): array
            {
                return $this->dns[$host] ?? [];
            }
        });
    }

    /** @return string[] */
    public function requestedUrls(): array
    {
        return array_map(fn ($r) => $r[0], $this->requests);
    }
}
