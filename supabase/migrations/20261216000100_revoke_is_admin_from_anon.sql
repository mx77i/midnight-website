-- is_admin() is only needed by signed-in users; anonymous visitors never call it.
revoke execute on function public.is_admin() from anon;
