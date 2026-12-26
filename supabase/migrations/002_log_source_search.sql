-- Food search logs use source = search. Safe to run on databases that already applied 001_init.sql.
alter type public.log_source add value if not exists 'search';
