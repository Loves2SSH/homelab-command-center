# Raspberry Pi 4B OpenMediaVault NAS Setup

Here is the process I used to deploy a headless Network Attached Storage server on a Raspberry Pi 4B running OpenMediaVault.

- Installed Raspberry Pi OS Lite (64-bit, Debian 13 Trixie) onto a microSD card using the Raspberry Pi Imager. I enabled SSH and password authentication in the advanced settings so I could run it without a monitor or keyboard.
- Booted the Pi, found its local IP address, and connected via SSH. Installed OpenMediaVault by running the official install script: `sudo wget -O - https://github.com/OpenMediaVault-Plugin-Developers/installScript/raw/master/install | sudo bash`. The system reboots automatically when it finishes.
- Logged into the OMV web dashboard at `http://<Pi_IP>` using the default admin credentials. Checked Services and SSH to confirm it was enabled, then locked it down to only allow authorized users.
- Created a dedicated user account and configured the shared folders with strict access controls. This prevents anyone else on my Wi-Fi network from accessing the NAS without logging in.
- Went to Services, then SMB/CIFS, and Shares in the dashboard. Enabled the share and set Public to No so it forces an authenticated login.
- Connected to the share in Dolphin using the SMB protocol (`smb://<Pi_IP>/<share_name>`). To make it a permanent mount, I added an entry to `/etc/fstab` using CIFS with a separate credentials file. Tested it with `sudo mount -a` and it mounted cleanly.
