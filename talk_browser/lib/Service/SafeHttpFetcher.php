<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Service;

use OCP\Http\Client\IClientService;
use OCP\Http\Client\IResponse;

/**
 * Fetches remote URLs for the OG proxies without letting redirects reach
 * private addresses.
 *
 * The HTTP client's own redirect handling is turned off. This class follows
 * redirects itself and runs UrlValidator on every target before requesting
 * it, so the guarantee holds even when the admin sets
 * `allow_local_remote_servers => true`, which disables Nextcloud's own
 * local-address checks. When those checks are on (the default), they and
 * Nextcloud's DNS pinning still apply to each request made here.
 *
 * Bodies are read from a stream and never beyond the caller's limit + 1 byte.
 */
class SafeHttpFetcher {
    public const MAX_REDIRECTS   = 5;
    private const DEFAULT_TIMEOUT = 10; // seconds
    private const CHUNK_BYTES    = 8192;

    public function __construct(
        private IClientService $clientService,
        private UrlValidator $urlValidator,
    ) {
    }

    /**
     * @param array<string, string> $headers  request headers
     * @param int $maxBytes  read at most this many body bytes (+1 to detect overflow)
     * @return array{body: string, contentType: string, exceeded: bool}|null
     *         null when the URL or any redirect target fails validation, the
     *         redirect limit is exceeded, the final status is not 2xx, or the
     *         request throws.
     */
    public function fetch(string $url, array $headers, int $maxBytes, int $timeout = self::DEFAULT_TIMEOUT): ?array {
        $client = $this->clientService->newClient();
        $options = [
            'headers'         => $headers,
            'timeout'         => $timeout,
            'allow_redirects' => false,
            'http_errors'     => false,
            'stream'          => true,
        ];

        $current = $url;
        for ($redirects = 0; ; $redirects++) {
            if (!$this->urlValidator->validateExternalUrl($current)) {
                return null;
            }

            try {
                $response = $client->get($current, $options);
            } catch (\Throwable $e) {
                return null;
            }

            $status = $response->getStatusCode();

            if ($status >= 300 && $status < 400) {
                $this->discard($response);
                $location = trim($response->getHeader('Location'));
                if ($location === '' || $redirects >= self::MAX_REDIRECTS) {
                    return null;
                }
                $next = self::resolveLocation($location, $current);
                if ($next === null) {
                    return null;
                }
                $current = $next;
                continue;
            }

            if ($status < 200 || $status >= 300) {
                $this->discard($response);
                return null;
            }

            try {
                [$body, $exceeded] = $this->readCapped($response, $maxBytes);
            } catch (\Throwable $e) {
                return null;
            }

            return [
                'body'        => $body,
                'contentType' => $response->getHeader('Content-Type'),
                'exceeded'    => $exceeded,
            ];
        }
    }

    /**
     * Read the body up to $maxBytes + 1 bytes.
     *
     * @return array{string, bool} the body (at most $maxBytes) and whether it was longer
     */
    private function readCapped(IResponse $response, int $maxBytes): array {
        $body = $response->getBody();

        if (is_string($body)) {
            return [substr($body, 0, $maxBytes), strlen($body) > $maxBytes];
        }
        if (!is_resource($body)) {
            return ['', false];
        }

        // Unbuffered, so fread() pulls only what we ask for.
        @stream_set_read_buffer($body, 0);

        $limit = $maxBytes + 1;
        $data = '';
        while (strlen($data) < $limit && !feof($body)) {
            $chunk = fread($body, min(self::CHUNK_BYTES, $limit - strlen($data)));
            if ($chunk === false || $chunk === '') {
                break;
            }
            $data .= $chunk;
        }
        fclose($body);

        $exceeded = strlen($data) > $maxBytes;
        return [$exceeded ? substr($data, 0, $maxBytes) : $data, $exceeded];
    }

    private function discard(IResponse $response): void {
        try {
            $body = $response->getBody();
            if (is_resource($body)) {
                fclose($body);
            }
        } catch (\Throwable $e) {
            // Nothing to release.
        }
    }

    /**
     * Resolve a Location header value against the URL that issued it.
     * Returns null when the base cannot be parsed.
     */
    public static function resolveLocation(string $location, string $base): ?string {
        // Drop any fragment; it is never sent to the server.
        $location = preg_replace('/#.*$/s', '', $location);

        if (preg_match('#^[a-z][a-z0-9+.\-]*:#i', $location)) {
            return $location; // absolute; the validator judges its scheme and host
        }

        $b = parse_url($base);
        if (!isset($b['scheme'], $b['host'])) {
            return null;
        }
        $scheme = $b['scheme'];
        $authority = $b['host'];
        if (str_contains($authority, ':')) {
            $authority = '[' . $authority . ']'; // bare IPv6 from parse_url
        }
        if (isset($b['port'])) {
            $authority .= ':' . $b['port'];
        }

        if (str_starts_with($location, '//')) {
            return $scheme . ':' . $location;
        }

        $origin = $scheme . '://' . $authority;
        $basePath = $b['path'] ?? '/';

        if ($location === '') {
            return $base;
        }
        if (str_starts_with($location, '/')) {
            return $origin . $location;
        }
        if (str_starts_with($location, '?')) {
            return $origin . $basePath . $location;
        }

        $dir = substr($basePath, 0, (int)strrpos($basePath, '/') + 1);
        return $origin . ($dir === '' ? '/' : $dir) . $location;
    }
}
