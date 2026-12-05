# Hotbar mastery

Each distinct skill in the five hotbar slots gains mastery equal to 2% of the character's qualifying victory Combat XP. The award per skill is the same whether the character has one skill equipped or five. The hotbar is checked when the victory is settled, before any level-up auto-assignment.

An eligible character can train skills through weapon-only victories. A skill can be unused, on cooldown, or assigned to any of the five slots. Skills left off the bar retain their mastery. Effective damage and support still share a separate mastery bonus based on contribution.

Combat victory XP trains the hotbar once. Co-op participants train their own bars from their own awarded XP. Useful support can qualify a player for shared victory XP. Proficiency allocations, ordinary quest and gathering XP, and training dummies grant no hotbar mastery.

Morphs share their original skill's mastery. Existing mastery and morph selections survive saves; no progress is reset. The mastery curve and morph unlock thresholds remain in place.

The runtime contract is exercised by `tools/verify-hotbar-mastery.mjs`.
