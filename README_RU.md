# util-linux

lsblk, lscpu, lsusb, lspci, last, mount, umount, blkid и dmesg для Windows, с опциями и выводом util-linux, на JScript.

| field | value |
|---|---|
| kind | cli |
| version | 0.2.0 |
| category | system |
| bin | `blkid` `dmesg` `last` `lsblk` `lscpu` `lspci` `lsusb` `mount` `umount` |
| src | `util-linux.js` `util-linux.wsf` |
| depends | `jslib` |
| license | MIT |

```bat
lsblk -f
lscpu
lsusb
lspci -nn -k
dmesg -T -l err,warn
last -n 10 -x
mount \nas\share Z:
umount Z:
blkid -o value -s UUID C:
```

Все девять команд — в `src/util-linux.js`, на [jslib][]; batget ставит исходники вместе с jslib; CI ещё упаковывает каждую в один `.bat` с помощью [batpak][] для работы без banix. Они читают WMI и журнал System; `mount` и `umount` вызывают `net use`, `subst` и `mountvol`.

Пакет [banix](https://github.com/slnknrr-dev/banix-system-in-batchfile-for-sysadmin) — Unix-подобного окружения для Windows на batch.

## Команды

| команда | опции | Windows |
|---|---|---|
| `lsblk` | `-b -d -f -J -l -n -o` | диски `disk0`, разделы `disk0p1`; MAJ:MIN — диск:раздел; дерево в ASCII |
| `lscpu` | `-J` | `Win32_Processor` |
| `lsusb` | `-d vendor:product` | USB-устройства из `Win32_PnPEntity`, все на шине 001 |
| `lspci` | `-n -nn -k -m` | PCI-устройства с шиной, устройством и функцией; `-k` называет драйвер |
| `dmesg` | `-l -T -t -x`, `--time-format iso` | журнал System с последнего запуска; в скобках секунды от запуска |
| `last` | `-n -F -x`, пользователи | входы и выходы (Winlogon 7001, 7002), запуски и выключения (Kernel-General 12, 13) |
| `mount` | `-t`, `-l` | показывает диски, сетевые диски (`cifs`), диски `subst` и тома в папках; подключает общую папку, папку или том |
| `umount` | `-f` | `net use /delete`, `subst /d`, `mountvol /d` |
| `blkid` | `-o value\|export\|full`, `-s TAG` | `LABEL`, `UUID` (серийный номер), `TYPE`, `PARTUUID` (идентификатор тома) |

У каждой команды есть `--help` и `--version`.

## Ограничения

- `last` видит только то, что ещё хранит журнал System.
- `lsusb` не знает номеров шин и дерева хабов.
- `mount` общей папки спрашивает пароль через `net use`, если он нужен.

## Установка

```bat
batget install util-linux
```

Без banix скачайте `.bat` из [последнего релиза](https://github.com/slnknrr-dev/util-linux-cli-in-jscript-for-pm_batget/releases/latest) и положите в `PATH`.

## Состояние

Работает. Тест из `test/` гоняется в CI на исходниках и на паках.

## Лицензия

MIT, см. [LICENSE.md](LICENSE.md). English: [README.md](README.md).

[jslib]: https://github.com/slnknrr-dev/jslib-lib-in-jscript-for-pm_batget
[batpak]: https://github.com/slnknrr-dev/batpak-cli-in-batchfile-for-pm_batget
