-- General education courses from the FCCU bachelor's catalog.
-- Safe to run again: existing courses are updated, not duplicated.
insert into public.departments (code, name) values
  ('BUSN', 'Business'),
  ('CSCS', 'Computer Science'),
  ('ENGL', 'English'),
  ('MATH', 'Mathematics'),
  ('PKST', 'Pakistan Studies'),
  ('SOCL', 'Sociology'),
  ('UNIV', 'University Courses'),
  ('URDU', 'Urdu')
on conflict (code) do update set name = excluded.name;

insert into public.courses (code, title, credit_hours, department_code) values
  ('BUSN 220', 'Entrepreneurship', '2', 'BUSN'),
  ('CSCS 100', 'Applications of Information and Communication Technologies', '3', 'CSCS'),
  ('ENGL 106', 'Functional English', '3', 'ENGL'),
  ('ENGL 108', 'Expository Writing', '3', 'ENGL'),
  ('MATH 108', 'Quantitative Reasoning I (Basic)', '3', 'MATH'),
  ('MATH 109', 'Quantitative Reasoning I (Advanced)', '3', 'MATH'),
  ('MATH 112', 'Quantitative Reasoning II (Basic)', '3', 'MATH'),
  ('MATH 113', 'Quantitative Reasoning II (Advanced)', '3', 'MATH'),
  ('PKST 101', 'Pakistan Studies', '2', 'PKST'),
  ('PKST 103', 'Ideology and Constitution of Pakistan', '2', 'PKST'),
  ('SOCL 104', 'Civics and Community Engagement', '2', 'SOCL'),
  ('UNIV 100', 'Foundations of University Education', '3', 'UNIV'),
  ('UNIV 200', 'Critical Thinking, Ethics, and Artificial Intelligence', '3', 'UNIV'),
  ('URDU 101', 'Communicative Urdu', '3', 'URDU')
on conflict (code) do update set
  title = excluded.title, credit_hours = excluded.credit_hours, department_code = excluded.department_code;
