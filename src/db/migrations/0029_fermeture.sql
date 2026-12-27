-- Fermer le compte d'une cave : ses retraits d'équipe (des adresses e-mail) doivent pouvoir partir.
-- La table est cloisonnée, propriétaire compris, et n'avait aucune règle de suppression : un DELETE retirait 0 ligne sans erreur.
-- `encave_app` ne reçoit aucun droit de plus. Mieux vaut un build à relancer qu'un site qui attend derrière un verrou (comme 0026).
SET LOCAL lock_timeout = '3s';--> statement-breakpoint
CREATE POLICY retraits_equipe_suppression ON retraits_equipe FOR DELETE USING (cave_id = cave_courante());
