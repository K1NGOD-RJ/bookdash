# BookDash Command Cheat Sheet

## SSH Into Server
```bash
ssh -i C:\Users\gamep\Downloads\ssh-key-2026-03-15.key ubuntu@163.176.209.171
```

---

## On the Server — Setup
```bash
cd /home/ubuntu/bookdash
source venv/bin/activate
```

---

## Fix GitHub Password Prompt (one-time setup)
```bash
# 1. Generate SSH key on server
ssh-keygen -t ed25519 -C "bookdash-server" -f ~/.ssh/id_ed25519 -N ""

# 2. Print public key — copy this and add to GitHub → Settings → SSH keys
cat ~/.ssh/id_ed25519.pub

# 3. Switch repo remote to SSH (replace with your actual repo path)
cd /home/ubuntu/bookdash
git remote set-url origin git@github.com:K1NGOD-RJ/bookdash.git

# 4. Verify — should not ask for password
git pull
```

---

## Deploy Updates (after pushing to GitHub)
```bash
cd /home/ubuntu/bookdash && source venv/bin/activate
git pull
python manage.py migrate              # run if there are new migrations
python manage.py collectstatic --noinput
sudo systemctl restart bookdash
```

---

## Database
```bash
python manage.py migrate              # apply new migrations
python manage.py migrate_to_email     # migrate accounts to email login
```

---

## Services — Restart / Status
```bash
sudo systemctl restart bookdash       # restart gunicorn (app)
sudo systemctl restart nginx          # restart nginx (web server)

sudo systemctl status bookdash        # check gunicorn status
sudo systemctl status nginx           # check nginx status
```

---

## Firewall / Networking
```bash
sudo ufw allow 8080                   # open port in UFW (currently inactive)
sudo iptables -L INPUT -n --line-numbers          # view iptables rules
sudo iptables -I INPUT 7 -m state --state NEW -p tcp --dport 8080 -j ACCEPT  # open port 8080
sudo netfilter-persistent save        # persist iptables rules

sudo ss -tlnp | grep 8080             # check what's listening on port 8080
```

---

## Nginx
```bash
sudo nginx -t                         # test nginx config before restarting
ls /etc/nginx/sites-enabled/          # check which sites are active
```

---

## Static Files
```bash
python manage.py collectstatic --noinput   # collect static files to staticfiles/
chmod 755 /home/ubuntu                     # fix nginx 403 on static files
chmod -R 755 /home/ubuntu/bookdash/staticfiles/
```

---

## Server Info
| Item | Value |
|------|-------|
| Public IP | 163.176.209.171 |
| App port | 8080 |
| Gunicorn port | 8001 (internal) |
| Project path | `/home/ubuntu/bookdash` |
| SSH key | `C:\Users\gamep\Downloads\ssh-key-2026-03-15.key` |
| Live URL | http://163.176.209.171:8080 |
