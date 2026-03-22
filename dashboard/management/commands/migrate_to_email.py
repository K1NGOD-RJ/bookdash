from django.contrib.auth.models import User
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'Migrate existing username-based accounts to email-based login'

    def handle(self, *args, **options):
        accounts = User.objects.all()
        if not accounts.exists():
            self.stdout.write('No accounts found.')
            return

        migrated = 0
        for user in accounts:
            already_done = user.email and user.username == user.email
            self.stdout.write(
                f'\nAccount: username="{user.username}"  email="{user.email}"'
                + (' (already migrated)' if already_done else '')
            )
            if already_done:
                continue

            email = input('  Enter email for this account (leave blank to skip): ').strip().lower()
            if not email:
                self.stdout.write('  Skipped.')
                continue

            if User.objects.filter(email=email).exclude(pk=user.pk).exists():
                self.stdout.write(
                    self.style.ERROR(f'  {email} is already used by another account. Skipped.')
                )
                continue

            user.username = email
            user.email = email
            user.save()
            self.stdout.write(self.style.SUCCESS(f'  ✓ Migrated → {email}'))
            migrated += 1

        self.stdout.write(f'\nDone. {migrated} account(s) migrated.')
