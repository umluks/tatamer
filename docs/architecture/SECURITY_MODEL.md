# 🛡️ FIGHTCORE — SECURITY & PRIVACY MODEL
**Modelo de Segurança, Proteção de Dados e Conformidade LGPD**

---

## 1. Princípios de Segurança
O FightCore adota os conceitos de **Security by Design** e **Privacy by Design**:
1. **Defesa em Profundidade:** A segurança não depende unicamente da camada de aplicação; o banco de dados impõe barreiras através de RLS.
2. **Princípio do Menor Privilégio:** Usuários, conexões de API e serviços operam com as permissões mínimas necessárias para suas atribuições.
3. **Não Exposição de Segredos:** Chaves de serviço e segredos nunca são transmitidos ao cliente web nem versionados no Git.

---

## 2. Autenticação e Gestão de Sessões

### 2.1. Administrador Geral (Super Admin)
- Login via identificador flexível (E-mail ou CPF normalizado).
- Senhas protegidas por hash criptográfico Blowfish / bcrypt no PostgreSQL via extensão `pgcrypto`.
- Emissão de tokens de sessão assinados com **HMAC SHA-256** utilizando segredo seguro em `JWT_SECRET`.
- Armazenamento em cookies estritamente `HTTP-Only`, `Secure` e `SameSite=Lax`.

### 2.2. Usuários da Academia (Tenant)
- Controle de papéis baseado em RBAC (`user_roles`).
- Separação estrita de perfis: um aluno não pode ter acesso à área administrativa ou aos registros de outros atletas.

---

## 3. Conformidade com a LGPD (Lei Geral de Proteção de Dados)
- **Dados Sensíveis de Menores:** Fichas médicas e dados de dependentes Kids só podem ser visualizados pelo administrador, professor autorizado ou pelo respectivo responsável legal vinculado em `student_guardians`.
- **Rastreabilidade e Auditoria:** Alterações críticas de dados e exclusões geram registros na tabela `audit_logs` contendo IP, timestamp, recurso alterado e `user_id`.
