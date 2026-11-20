-- Garage Marlot — schéma de la démo.
-- RLS activé sans aucune policy : seules les Edge Functions (clé service) lisent et écrivent.
-- Le front ne parle qu'à l'Edge Function « garage », protégée par le code PIN.

create table if not exists reglages (
  id text primary key default 'garage',
  valeur jsonb not null,
  maj_le timestamptz not null default now()
);

create table if not exists clients (
  id text primary key,
  civilite text,
  prenom text not null,
  nom text not null,
  telephone text not null,
  email text,
  adresse text,
  code_postal text,
  ville text,
  sms_optout boolean not null default false,
  notes text,
  cree_le timestamptz not null default now()
);

create table if not exists vehicules (
  id text primary key,
  client_id text not null references clients(id) on delete cascade,
  marque text not null,
  modele text not null,
  version text,
  motorisation text,
  energie text,
  couleur text not null default '',
  couleur_hex text not null default '#8E9499',
  carrosserie text not null default 'citadine',
  immatriculation text not null,
  departement text not null default '94',
  vin text,
  date_mise_circulation date,
  kilometrage integer not null default 0,
  km_par_an integer not null default 13000,
  date_dernier_ct date,
  date_derniere_revision date,
  km_derniere_revision integer,
  photo_url text,
  cree_le timestamptz not null default now()
);
create index if not exists vehicules_client_idx on vehicules (client_id);
create index if not exists vehicules_immat_idx on vehicules (immatriculation);

create table if not exists tarifs (
  id text primary key,
  categorie text not null,
  libelle text not null,
  reference text,
  type text not null default 'piece',
  prix_achat_ht numeric(10, 2) not null default 0,
  temps_mo numeric(6, 2)
);

create table if not exists interventions (
  id text primary key,
  vehicule_id text not null references vehicules(id) on delete cascade,
  client_id text not null references clients(id) on delete cascade,
  date date not null,
  km integer not null default 0,
  titre text not null,
  type text not null,
  lignes jsonb not null default '[]',
  total_ht numeric(10, 2) not null default 0,
  total_ttc numeric(10, 2) not null default 0,
  mecanicien text not null default '',
  facture_numero text not null default '',
  statut_facture text not null default 'emise',
  dictee text,
  cree_le timestamptz not null default now()
);
create index if not exists interventions_vehicule_idx on interventions (vehicule_id, date);

create table if not exists devis (
  id text primary key,
  numero text not null,
  client_id text references clients(id) on delete set null,
  vehicule_id text references vehicules(id) on delete set null,
  vehicule_info jsonb,
  statut text not null default 'en_attente',
  source text not null default 'manuel',
  titre text not null default '',
  versions jsonb not null default '[]',
  validite_jours integer not null default 30,
  notes text,
  recherche_id text,
  cree_le timestamptz not null default now()
);

create table if not exists atelier (
  id text primary key,
  vehicule_id text not null references vehicules(id) on delete cascade,
  client_id text not null references clients(id) on delete cascade,
  etape text not null default 'arrivee',
  ordre integer not null default 0,
  travaux text not null default '',
  mecanicien text not null default '',
  heure_promise timestamptz,
  montant_estime_ttc numeric(10, 2),
  photo_url text,
  devis_id text references devis(id) on delete set null,
  notes text,
  entree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);

create table if not exists messages (
  id text primary key,
  client_id text not null references clients(id) on delete cascade,
  vehicule_id text references vehicules(id) on delete set null,
  carte_id text references atelier(id) on delete set null,
  sens text not null,
  canal text not null default 'sms',
  texte text not null,
  photo_url text,
  statut text not null,
  auteur text not null,
  fournisseur text,
  fournisseur_id text,
  erreur text,
  jeton text unique,
  saisi_test boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists messages_client_idx on messages (client_id, cree_le);

create table if not exists rappels (
  id text primary key,
  client_id text not null references clients(id) on delete cascade,
  vehicule_id text not null references vehicules(id) on delete cascade,
  motif text not null,
  echeance date not null,
  raison text not null default '',
  texte text,
  statut text not null default 'a_valider',
  jeton text not null unique,
  canal text,
  envoye_le timestamptz,
  erreur text,
  cree_le timestamptz not null default now()
);

create table if not exists rendez_vous (
  id text primary key,
  client_id text references clients(id) on delete cascade,
  vehicule_id text references vehicules(id) on delete set null,
  nom_libre text,
  debut timestamptz not null,
  duree_min integer not null default 60,
  motif text not null default '',
  statut text not null default 'confirme',
  source text not null default 'garage',
  mecanicien text,
  rappel_id text references rappels(id) on delete set null,
  cree_le timestamptz not null default now()
);
create index if not exists rendez_vous_debut_idx on rendez_vous (debut);

create table if not exists recherches (
  id text primary key,
  vehicule jsonb not null default '{}',
  vehicule_id text references vehicules(id) on delete set null,
  piece text not null,
  resultat jsonb not null,
  cree_le timestamptz not null default now()
);

-- Verrouillage : RLS sans policy = aucun accès avec la clé publique.
alter table reglages enable row level security;
alter table clients enable row level security;
alter table vehicules enable row level security;
alter table tarifs enable row level security;
alter table interventions enable row level security;
alter table devis enable row level security;
alter table atelier enable row level security;
alter table messages enable row level security;
alter table rappels enable row level security;
alter table rendez_vous enable row level security;
alter table recherches enable row level security;

-- Photos (voitures, cartes grises, PV) : bucket public en lecture, pour que le lien du SMS s'ouvre
-- chez le client. L'écriture ne passe que par l'Edge Function (clé service).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
