export function ContractStatus({ selectedCount, me, round }) {
  if (!selectedCount) return null;
  const needed = round.trios * 3 + round.seqs * 4;
  if (me?.hasDropped) return <span className="selBadge warn">Já abateste</span>;
  return <span className={selectedCount >= needed ? "selBadge" : "selBadge warn"}>{selectedCount} sel. / mín. {needed}</span>;
}
