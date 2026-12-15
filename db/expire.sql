delete from labs_forma_studio.workspaces where expires_at<=now();
delete from labs_forma_studio.rate_limits where created_at < now()-interval '1 hour';
