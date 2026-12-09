"""Log in with your username or your email, in any capitals (Phillip, Dec 9:
he typed his email on the login screen and was told the password was wrong)."""

from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

User = get_user_model()


class UsernameOrEmailTokenSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        typed = (attrs.get(self.username_field) or '').strip()
        match = User.objects.filter(username__iexact=typed).first()
        if not match and '@' in typed:
            emails = User.objects.filter(email__iexact=typed)
            if emails.count() == 1:
                match = emails.first()
        if match:
            attrs[self.username_field] = match.get_username()
        return super().validate(attrs)


class LoginView(TokenObtainPairView):
    serializer_class = UsernameOrEmailTokenSerializer
