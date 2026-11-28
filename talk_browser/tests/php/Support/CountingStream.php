<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Support;

/**
 * Stream wrapper serving a body of N bytes ("x" repeated, or a given string)
 * and recording how many bytes were actually pulled from it, so tests can
 * prove a reader stopped early instead of loading the whole body.
 *
 * Usage: CountingStream::open(str_repeat('x', 6 * 1024 * 1024))
 */
class CountingStream
{
    private const PROTOCOL = 'counting';

    /** @var array<int, string> */
    private static array $bodies = [];
    /** @var array<int, int> */
    public static array $bytesRead = [];
    private static int $next = 0;

    /** @var resource|null Set by PHP for stream wrappers. */
    public $context;

    private int $id = 0;
    private int $pos = 0;

    /** @return array{resource, int} the stream and its id for bytesRead() */
    public static function open(string $body): array
    {
        if (!in_array(self::PROTOCOL, stream_get_wrappers(), true)) {
            stream_wrapper_register(self::PROTOCOL, self::class);
        }
        $id = ++self::$next;
        self::$bodies[$id] = $body;
        self::$bytesRead[$id] = 0;
        $fp = fopen(self::PROTOCOL . '://' . $id, 'rb');
        return [$fp, $id];
    }

    public static function bytesRead(int $id): int
    {
        return self::$bytesRead[$id];
    }

    public function stream_open(string $path, string $mode, int $options, ?string &$opened): bool
    {
        $this->id = (int)substr($path, strlen(self::PROTOCOL . '://'));
        return isset(self::$bodies[$this->id]);
    }

    public function stream_read(int $count): string|false
    {
        $chunk = substr(self::$bodies[$this->id], $this->pos, $count);
        $this->pos += strlen($chunk);
        self::$bytesRead[$this->id] += strlen($chunk);
        return $chunk;
    }

    public function stream_eof(): bool
    {
        return $this->pos >= strlen(self::$bodies[$this->id]);
    }

    public function stream_close(): void
    {
    }

    public function stream_stat(): array|false
    {
        return [];
    }

    // No stream_set_option(): PHP then applies stream_set_read_buffer()
    // generically, as it does for real socket and temp streams.
}
