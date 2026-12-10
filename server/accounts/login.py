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
            # Older sign-ups could share an email (Phillip, Dec 10: his email
            # matched two accounts and login refused). Use the account whose
            # password fits; if several fit, the one in the most circles.
            password = attrs.get('password') or ''
            fits = [u for u in User.objects.filter(email__iexact=typed) if u.check_password(password)]
            fits.sort(key=lambda u: (u.circle_memberships.count(), u.date_joined), reverse=True)
            match = fits[0] if fits else None
        if match:
            attrs[self.username_field] = match.get_username()
        return super().validate(attrs)


class LoginView(TokenObtainPairView):
    serializer_class = UsernameOrEmailTokenSerializer
