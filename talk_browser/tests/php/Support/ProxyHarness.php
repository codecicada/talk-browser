<?php

declare(strict_types=1);

namespace OCA\TalkContentBrowser\Tests\Support;

use OCP\Files\AppData\IAppDataFactory;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\IRequest;

/**
 * Wiring for running a proxy controller's proxy() end to end: a request
 * carrying `url`, and an empty in-memory app data store for the OG cache.
 */
class ProxyHarness
{
    public static function request(string $url): IRequest
    {
        return new class($url) implements IRequest {
            public function __construct(private string $url) {}

            public function getParam(string $key, mixed $default = null): mixed
            {
                return $key === 'url' ? $this->url : $default;
            }
        };
    }

    public static function appDataFactory(): IAppDataFactory
    {
        $folder = new class implements ISimpleFolder {
            /** @var array<string, ISimpleFile> */
            private array $files = [];

            public function getFile(string $name): ISimpleFile
            {
                if (!isset($this->files[$name])) {
                    throw new NotFoundException($name);
                }
                return $this->files[$name];
            }

            public function newFile(string $name, string $content = ''): ISimpleFile
            {
                return $this->files[$name] = new class($content) implements ISimpleFile {
                    public function __construct(private string $content) {}
                    public function getContent(): string { return $this->content; }
                    public function putContent(string $data): void { $this->content = $data; }
                };
            }
        };

        $appData = new class($folder) implements IAppData {
            public function __construct(private ISimpleFolder $folder) {}
            public function getFolder(string $name): ISimpleFolder { return $this->folder; }
            public function newFolder(string $name): ISimpleFolder { return $this->folder; }
        };

        return new class($appData) implements IAppDataFactory {
            public function __construct(private IAppData $appData) {}
            public function get(string $appId): IAppData { return $this->appData; }
        };
    }
}
