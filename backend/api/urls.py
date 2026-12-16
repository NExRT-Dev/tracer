from django.urls import path
from . import views

# urlpatterns = [
#     path('servers', views.server_list, name='server-list'),
#     path('ping', views.ping, name='ping'),
# ]


from django.urls import path
from . import views

urlpatterns = [
    path('servers', views.server_list, name='server-list'),
]