# What playing together stores, and who can read it

One page for Paul. Everything here is closed today: no real player has used it.

| What | Where | How long | Who can read it |
|---|---|---|---|
| The name you choose for playing, and your privacy choices, with who may reach you | Playground's database | Until you change it | People in the same world see the name. Not your email, not your account |
| Worlds: title, code, who may enter, who was removed | Playground's database | Until deleted there | Members see title and code |
| Chat | Playground's database | Ten minutes. Removed while anybody anywhere has the game open; otherwise by the clean-up `live_purge()`, which has to run every 5 minutes | Who it was written to, and whoever runs the database |
| Calls: who, when, how it ended | Playground's database | One day after the end, by the same clean-up | The two people, and whoever runs the database |
| Voice | Nowhere. It goes from device to device, encrypted | Not recorded | The people in the talk. They can learn each other's internet address, unless a relay is used |
| Reports | Playground's list of reports | 180 days | Moderators |
| With a report: up to ten last lines of the reported person that the reporter could read, the name and the world's title | Playground's database (new safety rules) | 180 days, also after either account is deleted | Moderators, and whoever runs the database |
| Whom you blocked: an id made for this list, and the name at that time | Playground's database (new safety rules) | Until you take it back | Only you |
| Positions | The newest one in the database; the room's memory | Until the next one | People in the same world |
| What you lit, planted, dug, carried, built together | The room's own storage | Until the host closes the world for good, or nobody came for 180 days | People in that world |
| Who was in that world: an id that means nothing elsewhere, and the chosen name | The room's own storage | The same | Only the room |
| Sign-in token | The room's memory | While you are there, at most a minute longer. Never written, never in a log | Nobody |
| Who you muted | Your own browser's memory | Until you reload | Only you |

**First settings are the calm ones.** Strangers in the same world can write where everybody reads, and ask to join in. They cannot call or write privately. *Quiet* lets only friends ask for anything. Rude words are covered by a simple list (`app/src/multiplayer/live/words.ts`); it catches the plain ones, not every trick, in chat, names and world titles. Who may reach you also counts for voice nearby, because a voice line shows the internet address.

**What somebody can do:** mute (can be taken back), block (both ways, at once, everywhere; it can be taken back under *World → People you blocked*), report, leave. A host can also remove somebody and close the world.

**What nobody can do:** push, hurt, steal from or move another person. A gift, a dance, a journey or a trade needs a yes.

**Two weak points, said openly**
- If a world is closed through the database while nobody is in the room, the room's own storage of that world stays until the 180 days are over.
- A report reaches a list. Somebody has to read it. That person has to be named before strangers can meet.
