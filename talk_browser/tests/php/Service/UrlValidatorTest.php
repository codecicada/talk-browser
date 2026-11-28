<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Service;

use OCA\TalkContentBrowser\Service\DnsResolver;
use OCA\TalkContentBrowser\Service\UrlValidator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * UrlValidator with DNS replaced by a fixed host => IPs map, so no test
 * touches the network.
 */
class UrlValidatorTest extends TestCase
{
    /** @param array<string, string[]> $dns */
    private function validator(array $dns = []): UrlValidator
    {
        $resolver = new class($dns) extends DnsResolver {
            /** @param array<string, string[]> $dns */
            public function __construct(private array $dns) {}

            public function resolve(string $host): array
            {
                return $this->dns[$host] ?? [];
            }
        };

        return new UrlValidator($resolver);
    }

    /** @return array<string, array{string}> */
    public static function blockedRawIps(): array
    {
        return [
            'IPv4 loopback'      => ['http://127.0.0.1/'],
            'IPv4 10/8'          => ['http://10.0.0.1/'],
            'IPv4 172.16/12'     => ['http://172.16.0.1/'],
            'IPv4 192.168/16'    => ['http://192.168.1.1/'],
            'cloud metadata'     => ['http://169.254.169.254/latest/meta-data/'],
            'IPv4 0/8'           => ['http://0.0.0.0/'],
            'IPv6 loopback'      => ['http://[::1]/'],
            'IPv6 link-local'    => ['http://[fe80::1]/'],
            'IPv6 ULA'           => ['http://[fc00::1]/'],
        ];
    }

    #[DataProvider('blockedRawIps')]
    public function testRawPrivateOrReservedIpIsBlocked(string $url): void
    {
        $this->assertFalse($this->validator()->validateExternalUrl($url));
    }

    public function testRawPublicIpIsAllowed(): void
    {
        $this->assertTrue($this->validator()->validateExternalUrl('https://93.184.216.34/page'));
    }

    public function testRawIpIsNotResolvedThroughDns(): void
    {
        // The resolver would say "private", but a raw public IP must be judged directly.
        $v = $this->validator(['93.184.216.34' => ['127.0.0.1']]);
        $this->assertTrue($v->validateExternalUrl('http://93.184.216.34/'));
    }

    /** @return array<string, array{string}> */
    public static function rejectedShapes(): array
    {
        return [
            'ftp scheme'  => ['ftp://example.com/file'],
            'file scheme' => ['file:///etc/passwd'],
            'no host'     => ['http:///path'],
            'no scheme'   => ['example.com/path'],
            'empty'       => [''],
        ];
    }

    #[DataProvider('rejectedShapes')]
    public function testNonHttpOrHostlessUrlIsRejected(string $url): void
    {
        $v = $this->validator(['example.com' => ['93.184.216.34']]);
        $this->assertFalse($v->validateExternalUrl($url));
    }

    public function testHostnameResolvingToPublicIpIsAllowed(): void
    {
        $v = $this->validator(['example.com' => ['93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946']]);
        $this->assertTrue($v->validateExternalUrl('https://example.com/'));
    }

    public function testHostnameResolvingToPrivateIpIsBlocked(): void
    {
        $v = $this->validator(['internal.example' => ['10.1.2.3']]);
        $this->assertFalse($v->validateExternalUrl('https://internal.example/'));
    }

    public function testHostnameWithMixedPublicAndPrivateIpsIsBlocked(): void
    {
        $v = $this->validator(['mixed.example' => ['93.184.216.34', '127.0.0.1']]);
        $this->assertFalse($v->validateExternalUrl('https://mixed.example/'));
    }

    public function testDnsFailureIsBlocked(): void
    {
        $this->assertFalse($this->validator()->validateExternalUrl('https://nxdomain.example/'));
    }

    public function testUppercaseSchemeIsAccepted(): void
    {
        $v = $this->validator(['example.com' => ['93.184.216.34']]);
        $this->assertTrue($v->validateExternalUrl('HTTPS://example.com/'));
    }
}
