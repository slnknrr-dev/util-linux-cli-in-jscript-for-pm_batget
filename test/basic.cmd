@echo off
rem util-linux against what every Windows has: a disk with C: on NTFS, a processor, a System log.
setlocal
set "T=%TEMP%\util-linux-test.%RANDOM%.txt"
call "%TU%\lsblk%X%" >"%T%"
findstr /r /c:"^NAME  *MAJ:MIN RM  *SIZE RO TYPE MOUNTPOINTS$" "%T%" >NUL && echo ok lsblk header
findstr /r /c:"^disk[0-9]  .* disk *$" "%T%" >NUL && echo ok lsblk disk
findstr /r /c:"part C:.$" "%T%" >NUL && echo ok lsblk C:
call "%TU%\lsblk%X%" -f -l -n >"%T%"
findstr /r /c:"^disk[0-9]p[0-9]  *ntfs .*C:.$" "%T%" >NUL && echo ok lsblk -f
call "%TU%\lsblk%X%" -J -d | findstr /c:"\"blockdevices\": [" >NUL && echo ok lsblk -J
call "%TU%\lscpu%X%" >"%T%"
findstr /r /c:"^Architecture: *x86_64$" /c:"^Architecture: *aarch64$" "%T%" >NUL && echo ok lscpu arch
findstr /r /c:"^CPU(s): *[1-9][0-9]*$" "%T%" >NUL && echo ok lscpu cpus
findstr /r /c:"^Byte Order: *Little Endian$" "%T%" >NUL && echo ok lscpu order
call "%TU%\lsusb%X%" >NUL
echo lsusb: %errorlevel%
call "%TU%\lsusb%X%" -d ffff:ffff
echo lsusb -d none: %errorlevel%
call "%TU%\lspci%X%" -nn >NUL
echo lspci: %errorlevel%
call "%TU%\mount%X%" >"%T%"
findstr /r /c:"^C: on C:. type ntfs (r[ow])$" "%T%" >NUL && echo ok mount
call "%TU%\mount%X%" -t banixnone
echo mount -t: %errorlevel%
call "%TU%\blkid%X%" C: >"%T%"
findstr /r /c:"^C: UUID=.* TYPE=.ntfs." "%T%" >NUL && echo ok blkid
call "%TU%\blkid%X%" -o value -s TYPE C:
call "%TU%\blkid%X%" Q:
echo blkid none: %errorlevel%
call "%TU%\umount%X%" Q: 2>NUL
echo umount none: %errorlevel%
call "%TU%\dmesg%X%" -x -l err,warn,info,crit >NUL
echo dmesg: %errorlevel%
call "%TU%\last%X%" -n 3 >"%T%"
findstr /b /c:"wtmp begins " "%T%" >NUL && echo ok last
call "%TU%\lsblk%X%" -o BOGUS 2>&1
echo rc %errorlevel%
del "%T%" >NUL 2>&1
