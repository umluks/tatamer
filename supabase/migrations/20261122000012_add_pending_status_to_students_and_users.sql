-- Permite o status 'pending' (aguardando aprovação do administrador) e 'rejected' (recusado)
-- para auto-cadastro de novos alunos e seus usuários correspondentes.

ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_status_check;
ALTER TABLE app_users ADD CONSTRAINT app_users_status_check 
  CHECK (status IN ('active', 'inactive', 'suspended', 'pending', 'rejected'));

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_status_check;
ALTER TABLE students ADD CONSTRAINT students_status_check 
  CHECK (status IN ('active', 'inactive', 'suspended', 'pending', 'rejected'));
