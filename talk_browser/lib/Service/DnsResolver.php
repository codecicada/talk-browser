<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Service;

/**
 * Resolves a hostname to its IP addresses. Kept separate from UrlValidator so
 * tests can substitute fixed answers instead of querying real DNS.
 */
class DnsResolver {

    /**
     * Resolves a hostname to all of its IP addresses (A + AAAA records).
     * Falls back to gethostbyname() for IPv4 if dns_get_record() is unavailable.
     *
     * Returns an empty array on resolution failure.
     *
     * @return string[]
     */
    public function resolve(string $host): array {
        $ips = [];

        // Primary: dns_get_record() for both A and AAAA records.
        if (function_exists('dns_get_record')) {
            $records = @dns_get_record($host, DNS_A | DNS_AAAA);
            if (is_array($records) && !empty($records)) {
                foreach ($records as $record) {
                    if (isset($record['ip'])) {
                        $ips[] = $record['ip'];   // A record (IPv4)
                    } elseif (isset($record['ipv6'])) {
                        $ips[] = $record['ipv6']; // AAAA record (IPv6)
                    }
                }
                return $ips;
            }
        }

        // Fallback: gethostbyname() (IPv4 only).
        // If resolution fails it returns the hostname unchanged — treat as failure.
        $resolved = gethostbyname($host);
        if ($resolved === $host) {
            return []; // Resolution failed
        }

        return [$resolved];
    }
}
