from django.contrib.auth.models import User
from django.db import models


class Wishlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='wishlists')
    slug = models.CharField(max_length=100)
    name = models.CharField(max_length=200)
    url = models.URLField(max_length=500)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'slug')
        ordering = ['order', 'created_at']

    def __str__(self):
        return f'{self.user.username} / {self.name}'


class WishlistTarget(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='targets')
    asin = models.CharField(max_length=20)
    target_price = models.FloatField()

    class Meta:
        unique_together = ('user', 'asin')

    def __str__(self):
        return f'{self.user.username} / {self.asin} → {self.target_price}'


class Author(models.Model):
    GENDER_CHOICES = [
        ('M', 'Masculino'),
        ('F', 'Feminino'),
        ('NB', 'Não-Binário'),
        ('', 'Não informado'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='authors')
    name = models.CharField(max_length=200)
    country = models.CharField(max_length=100, blank=True)
    photo_url = models.URLField(blank=True)
    gender = models.CharField(max_length=2, choices=GENDER_CHOICES, blank=True, default='')
    prizes = models.JSONField(default=list, blank=True)

    class Meta:
        unique_together = ('user', 'name')

    def __str__(self):
        return f'{self.user.username} / {self.name}'


class Book(models.Model):
    FORMAT_CHOICES = [
        ('Físico', 'Físico'),
        ('Ebook', 'Ebook'),
        ('Audiobook', 'Audiobook'),
    ]
    TYPE_CHOICES = [
        ('Ficção', 'Ficção'),
        ('Não-Ficção', 'Não-Ficção'),
        ('Filosofia', 'Filosofia'),
        ('Técnico', 'Técnico'),
        ('Outro', 'Outro'),
    ]
    STATUS_CHOICES = [
        ('lido', 'Lido'),
        ('lendo', 'Lendo'),
        ('quero_ler', 'Quero Ler'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='books')
    title = models.CharField(max_length=500)
    author_name = models.CharField(max_length=200)
    country = models.CharField(max_length=100, blank=True)
    completion_date = models.DateField(null=True, blank=True)
    rating = models.FloatField(default=0)
    pages = models.IntegerField(default=0)
    format = models.CharField(max_length=50, choices=FORMAT_CHOICES, default='Físico')
    language = models.CharField(max_length=50, default='Português')
    book_type = models.CharField(max_length=100, choices=TYPE_CHOICES, default='Ficção')
    cover_url = models.URLField(blank=True)
    isbn = models.CharField(max_length=20, blank=True)
    arrival_date = models.DateField(null=True, blank=True)
    release_year = models.PositiveSmallIntegerField(null=True, blank=True)
    publisher = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='lido')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-completion_date', '-created_at']

    def __str__(self):
        return f'{self.user.username} / {self.title}'
