import { useSpellStore } from '../store/SpellStore'
import type { Character } from '../../../shared/types/Character'

const spellStore = useSpellStore()

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
function getSpellsForCharacter(character: Character) {
  return character.spellIds
    .map((id) => spellStore.getById(id))
    .filter((s): s is NonNullable<typeof s> => !!s)
}
