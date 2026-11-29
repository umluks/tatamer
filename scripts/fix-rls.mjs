import { createSecureDbClient } from "./db-client.mjs";

const client = createSecureDbClient();

async function run() {
  await client.connect();

  console.log("Aplicando políticas allow_select para student_graduations e attendances...");

  await client.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'student_graduations' AND policyname = 'allow_select_graduations'
      ) THEN
        CREATE POLICY allow_select_graduations ON student_graduations FOR SELECT USING (true);
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'attendances' AND policyname = 'allow_select_attendances'
      ) THEN
        CREATE POLICY allow_select_attendances ON attendances FOR SELECT USING (true);
      END IF;
    END $$;
  `);

  console.log("Políticas aplicadas com sucesso!");
  await client.end();
}

run().catch(console.error);
