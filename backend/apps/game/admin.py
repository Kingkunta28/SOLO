from django.contrib import admin

from .models import Badge, Profile, Quest, Reflection, UserBadge, XPHistory

admin.site.register(Profile)
admin.site.register(Quest)
admin.site.register(XPHistory)
admin.site.register(Reflection)
admin.site.register(Badge)
admin.site.register(UserBadge)
