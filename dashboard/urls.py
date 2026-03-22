from django.urls import path
from . import views

urlpatterns = [
    path('', views.overview, name='overview'),
    path('autores/', views.authors, name='authors'),
    path('lista-de-desejos/set-target/', views.set_wishlist_target, name='set_wishlist_target'),
    path('lista-de-desejos/add/', views.add_wishlist, name='add_wishlist'),
    path('lista-de-desejos/<str:wishlist_id>/edit/', views.edit_wishlist, name='edit_wishlist'),
    path('lista-de-desejos/<str:wishlist_id>/delete/', views.delete_wishlist, name='delete_wishlist'),
    path('lista-de-desejos/<str:wishlist_id>/', views.wishlist, name='wishlist_detail'),
    path('lista-de-desejos/', views.wishlist, name='wishlist'),
]
