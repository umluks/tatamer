# Base de Conhecimento: Contexto do Projeto FightCore

## O que é o FightCore?
O FightCore é a plataforma definitiva de gestão para o ecossistema de artes marciais. Ele resolve os problemas crônicos de academias e dojos:
- Controle arcaico de presença em papel ou fichas físicas.
- Desorganização e perda de prazos de graduação de faixas e graus.
- Taxas abusivas cobradas por gateways tradicionais de pagamento sobre mensalidades.
- Dificuldade de comunicação com pais e responsáveis por alunos Kids.
- Ausência de presença digital própria e profissional para a academia.

## Estrutura Multi-Tenant
Cada academia aprovada ganha seu próprio ecossistema com slug único:
- Landing page pública: `/academia/[slug]`
- Painel Administrativo: `/academia/[slug]/admin`
- Portal do Professor: `/academia/[slug]/professor`
- Portal do Aluno: `/academia/[slug]/aluno`
- Portal do Responsável: `/academia/[slug]/responsavel`
- Manifest PWA dinâmico: `/api/tenants/[slug]/manifest`
