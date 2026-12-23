// A new player's Start Game goes to Living Earth (brief 160). Checks about the Central Sanctuary choose it first, as a player does.
/** Page, frame or region holding the Start Game card: choose the Central Sanctuary under "Choose another place", then start. */
export async function startSanctuary(at, timeout = 60000) {
  await at.getByText('Choose another place').click({timeout});
  await at.locator('input[name="start-destination"][value="sanctuary"]').check({timeout});
  await at.getByRole('button', {name: 'Start Game', exact: true}).click({timeout});
}
