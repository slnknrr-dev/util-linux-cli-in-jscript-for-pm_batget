# util-linux

lsblk, lscpu, lsusb, lspci, last, mount, umount, blkid and dmesg for Windows, with the options and output of util-linux, written in JScript.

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

All nine commands are in `src/util-linux.js`, on [jslib][]; batget installs the sources together with jslib; CI also packs each into one `.bat` file with [batpak][] for use without banix. They read WMI and the System log; `mount` and `umount` call `net use`, `subst` and `mountvol`.

A package of [banix](https://github.com/slnknrr-dev/banix-system-in-batchfile-for-sysadmin), a Unix-like userland for Windows written in batch.

## Commands

| command | options | Windows |
|---|---|---|
| `lsblk` | `-b -d -f -J -l -n -o` | disks `disk0`, partitions `disk0p1`; MAJ:MIN is disk:partition; the tree in ASCII |
| `lscpu` | `-J` | `Win32_Processor` |
| `lsusb` | `-d vendor:product` | USB devices of `Win32_PnPEntity`, all on bus 001 |
| `lspci` | `-n -nn -k -m` | PCI devices with bus, device and function; `-k` names the driver |
| `dmesg` | `-l -T -t -x`, `--time-format iso` | the System log since the last start; seconds since the start in brackets |
| `last` | `-n -F -x`, users | logons and logoffs (Winlogon 7001, 7002), starts and shutdowns (Kernel-General 12, 13) |
| `mount` | `-t`, `-l` | lists drives, network drives (`cifs`), `subst` drives and volume folders; mounts a share, a folder or a volume |
| `umount` | `-f` | `net use /delete`, `subst /d`, `mountvol /d` |
| `blkid` | `-o value\|export\|full`, `-s TAG` | `LABEL`, `UUID` (the serial), `TYPE`, `PARTUUID` (the volume id) |

Every command has `--help` and `--version`.

## Limitations

- `last` reaches only as far back as the System log does.
- `lsusb` does not know bus numbers or the tree of hubs.
- `mount` of a network share asks for a password through `net use` when it needs one.

## Install

```bat
batget install util-linux
```

Without banix, download the `.bat` files from the [latest release](https://github.com/slnknrr-dev/util-linux-cli-in-jscript-for-pm_batget/releases/latest) and put them on `PATH`.

## Status

Works. The test in `test/` runs in CI against the sources and against the packs.

## License

MIT, see [LICENSE.md](LICENSE.md). По-русски: [README_RU.md](README_RU.md).

[jslib]: https://github.com/slnknrr-dev/jslib-lib-in-jscript-for-pm_batget
[batpak]: https://github.com/slnknrr-dev/batpak-cli-in-batchfile-for-pm_batget
