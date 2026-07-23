INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM auth.users WHERE email='ecbastos@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'instrutor'::app_role FROM auth.users WHERE email='ecbastos@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;