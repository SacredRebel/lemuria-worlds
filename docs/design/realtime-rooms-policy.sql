-- Lemuria Worlds online rooms: Realtime Authorization for private broadcast channels.
-- PROPOSAL ONLY. Not applied anywhere. Applying it changes Playground's hosted database
-- (project prxxjicrzhfosqggqtup), which needs Paul's reviewed approval. Test it in a disposable
-- Supabase branch first.
--
-- What it allows: signed-in Playground accounts may join, receive and send *broadcast* messages on
-- topics named `lemuria-world:<room>`. Nothing is stored: Realtime only checks these policies when a
-- client joins and does not keep messages in realtime.messages. Presence is not used.
-- What it does not do: it does not let anonymous visitors in, does not touch any public table, and
-- does not apply to any other topic.
--
-- After applying, also turn OFF "Allow public access" in Dashboard → Realtime → Settings if no other
-- app relies on public channels (check first), so private channels are enforced.

create policy "lemuria worlds rooms: signed-in travelers can receive"
on realtime.messages
for select
to authenticated
using (
  (select realtime.topic()) like 'lemuria-world:%'
  and realtime.messages.extension = 'broadcast'
);

create policy "lemuria worlds rooms: signed-in travelers can send"
on realtime.messages
for insert
to authenticated
with check (
  (select realtime.topic()) like 'lemuria-world:%'
  and realtime.messages.extension = 'broadcast'
);

-- Rollback:
-- drop policy "lemuria worlds rooms: signed-in travelers can receive" on realtime.messages;
-- drop policy "lemuria worlds rooms: signed-in travelers can send" on realtime.messages;
