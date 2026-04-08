from django.urls import path
from . import views

urlpatterns = [
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('register/', views.register_view, name='register'),
    path('', views.overview, name='overview'),
    path('autores/', views.authors, name='authors'),
    path('livros/buscar/', views.book_search, name='book_search'),
    path('livros/adicionar/', views.add_book, name='add_book'),
    path('livros/<int:book_id>/excluir/', views.delete_book, name='delete_book'),
    path('livros/<int:book_id>/editar/', views.edit_book, name='edit_book'),
    path('livros/<int:book_id>/capa/', views.edit_book_cover, name='edit_book_cover'),
    path('livros/<int:book_id>/status/', views.set_book_status, name='set_book_status'),
    path('estante/', views.bookshelf, name='bookshelf'),
    path('autores/editar/', views.edit_author, name='edit_author'),
    path('lista-de-desejos/set-target/', views.set_wishlist_target, name='set_wishlist_target'),
    path('lista-de-desejos/add/', views.add_wishlist, name='add_wishlist'),
    path('lista-de-desejos/<str:wishlist_id>/edit/', views.edit_wishlist, name='edit_wishlist'),
    path('lista-de-desejos/<str:wishlist_id>/delete/', views.delete_wishlist, name='delete_wishlist'),
    path('lista-de-desejos/<str:wishlist_id>/', views.wishlist, name='wishlist_detail'),
    path('lista-de-desejos/', views.wishlist, name='wishlist'),
    path('config/', views.config_panel, name='config_panel'),
    path('config/<int:user_id>/senha/', views.config_set_password, name='config_set_password'),
    path('config/<int:user_id>/atualizar/', views.config_update_user, name='config_update_user'),
    path('config/<int:user_id>/excluir/', views.config_delete_user, name='config_delete_user'),
]
