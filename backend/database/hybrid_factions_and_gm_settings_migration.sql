-- ============================================================================
-- CYBERPUNK RED BUDDY: HYBRID FACTIONS & GM CAMPAIGN SETTINGS MIGRATION
-- ============================================================================
-- Additive, idempotent, non-destructive migration.
-- Preserves all existing tables, memberships, characters, and defaults.
-- Run in Supabase Dashboard -> SQL Editor -> New Query.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. GLOBAL READ-ONLY DEFAULT FACTIONS & ORGANIZATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.default_factions (
  id text PRIMARY KEY,
  name text NOT NULL,
  alias text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('megacorp', 'gang', 'organization', 'faction')),
  creed text NOT NULL DEFAULT '',
  threat_level text NOT NULL DEFAULT 'Moderate' CHECK (threat_level IN ('Low', 'Moderate', 'High', 'Very High', 'Extreme')),
  influence_level text NOT NULL DEFAULT '',
  reputation text NOT NULL DEFAULT '',
  territory text NOT NULL DEFAULT '',
  headquarters text NOT NULL DEFAULT '',
  leaders jsonb NOT NULL DEFAULT '[]'::jsonb,
  specialties jsonb NOT NULL DEFAULT '[]'::jsonb,
  signature_gear jsonb NOT NULL DEFAULT '[]'::jsonb,
  allies jsonb NOT NULL DEFAULT '[]'::jsonb,
  enemies jsonb NOT NULL DEFAULT '[]'::jsonb,
  affiliations text NOT NULL DEFAULT '',
  overview text NOT NULL DEFAULT '',
  history text NOT NULL DEFAULT '',
  tactical_profile text NOT NULL DEFAULT '',
  edgerunner_advisory text NOT NULL DEFAULT '',
  additional_info text NOT NULL DEFAULT '',
  image_url text,
  accent_color text NOT NULL DEFAULT '#ff003c',
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.default_factions (
  id, name, alias, category, creed, threat_level, influence_level, reputation,
  territory, headquarters, leaders, specialties, signature_gear, allies, enemies,
  affiliations, overview, history, tactical_profile, edgerunner_advisory,
  additional_info, image_url, accent_color
)
VALUES
  ('arasaka', 'ARASAKA CORPORATION', 'The Black Dragon // Corporate Hegemon', 'megacorp', 'Security, Honor, and Absolute Corporate Dominion.', 'Extreme', 'Global Superpower', '', 'Corporate Plaza, City Center, Arasaka Waterfront', 'Tokyo, Japan (Arasaka Tower, Night City)', '["Saburo Arasaka (Emperor)","Hanako Arasaka","Yorinobu Arasaka","Goro Takemura"]'::jsonb, '["Corporate Security","Banking & Asset Management","Wetware & Relic Tech","Private Military Forces"]'::jsonb, '["Arasaka 1204 Pistol","Arasaka Tamayura","Subdermal Black-ICE Plating","Jinguji Nanoweave Suits"]'::jsonb, '["Tyger Claws (Clandestine proxy)","NCPD (Financial donor)"]'::jsonb, '["Militech","Kang-Tao","Maelstrom"]'::jsonb, '', 'Founded in the late 19th century and steered to global dominance by the ruthless centenarian Saburo Arasaka, Arasaka Corporation is the most feared defense contractor, security provider, and financial conglomerate on Earth. Their armed black-ops operatives guard megacorporate elites across all continents.', 'After the cataclysmic detonation of Arasaka Tower during the 4th Corporate War in 2023, Arasaka was banned from American soil. In 2070, Mayor Lucius Rhyne invited them back to protect Night City from NUSA reunification, cementing their stranglehold over the City Center.', 'Arasaka security details deploy disciplined corporate samurai equipped with top-tier reflex boosters, internal cyberdecks with military-grade counter-ICE, and heavy smart-targeting submachine guns. They fight in coordinated fireteams supported by autonomous gunships.', 'Never cross an Arasaka executive without a clean exit route and off-grid burner identity. Their internal counter-intelligence division will trace contract payments down to the penny.', '', NULL, '#ff003c'),
  ('militech', 'MILITECH ARMS INTERNATIONAL', 'The War Machine // NUSA Hammer', 'megacorp', 'Peace Through Superior Firepower.', 'Extreme', 'Global Superpower', '', 'Heywood, Militech Proving Grounds, Santo Domingo Borders', 'Washington D.C., NUSA (Militech Tower, Night City)', '["Donald Lundee (CEO)","Rosalind Myers (NUSA President / Former CEO)","Meredith Stout"]'::jsonb, '["Heavy Military Hardware","Armored Combat Vehicles","Small Arms Manufacturing","Government PMC Contracts"]'::jsonb, '["Militech M-10AF Lexington","Militech Crusher Shotgun","Basilisk Hovertank","Titan Exoskeleton"]'::jsonb, '["New United States of America (NUSA)","6th Street (Covert armaments distributor)"]'::jsonb, '["Arasaka","Kang-Tao","Maelstrom","Wraiths"]'::jsonb, '', 'Militech is the premier arms manufacturer and military supplier in the Western Hemisphere. Functioning virtually as the standing army of the New United States of America, Militech produces everything from standard 9mm service pistols to planetary combat hovertanks and orbital drop pods.', 'A fierce adversary of Arasaka throughout the brutal 4th Corporate War, Militech suffered heavy losses but consolidated massive power over the NUSA federal government. In Night City, they wage a ceaseless cold war against Arasaka influence across the Pacific Rim.', 'Militech infantry favor relentless frontal suppression: heavy ballistic armor, drone strike support, high-caliber assault rifles, and cybernetically reinforced shock troopers. They do not negotiate once tactical engagement parameters are authorized.', 'Militech pays well for corporate espionage against Arasaka, but treats independent contractors as disposable collateral. Clear your operational trails immediately.', '', NULL, '#0088ff'),
  ('kang-tao', 'KANG-TAO', 'The Smart Weapon Pioneers', 'megacorp', 'Targeting Perfection via Autonomous Computation.', 'Very High', 'Global Tech Giant', '', 'Charter Hill, Pacific Outposts, High-Tech Industrial Hubs', 'Shenyang, China (Charter Hill Complex, Night City)', '["Zhiming Xu (Chief Executive)","Hellman (Former Arasaka Relic Scientist)"]'::jsonb, '["Smart-Targeting Microchips","Guided Gyrojet Munitions","Advanced Kinetic Batteries","Biometric Net Security"]'::jsonb, '["Kang-Tao G-58 Dian SMG","Kang-Tao L-69 Zhuo Smart Shotgun","Smart-Link Cyberware Grips"]'::jsonb, '["Far East Trade League"]'::jsonb, '["Arasaka","Militech","Tyger Claws"]'::jsonb, '', 'A newly ascended Asian corporate powerhouse that underwent explosive growth in the 2060s. Kang-Tao revolutionized urban warfare by inventing self-guiding smart weapons that curve bullets around cover to strike enemy vitals with computer-calculated lethal accuracy.', 'Formerly a stagnant state-backed defense firm, Kang-Tao underwent aggressive restructuring and poached top engineers from across the globe. Their cutting-edge smart weaponry forced Militech and Arasaka to scramble to match their computational tracking patents.', 'Kang-Tao operatives rarely aim down physical sights; their weapons calculate enemy coordinates through cover and deploy trajectory-correcting micro-thruster bullets. Engaging them in open ground is suicide.', 'If hunting or escorting high-value Kang-Tao assets, carry electromagnetic jammer grenades or signal-scrambling cyberware to break smart bullet trajectory locks.', '', NULL, '#ffb700'),
  ('trauma-team', 'TRAUMA TEAM INTERNATIONAL', 'The 3-Minute Life Savers // Combat Medics', 'megacorp', 'From Distress Call to Extraction in Under 180 Seconds.', 'Very High', 'Dominant Medical Monopoly', '', 'All Night City Sectors (Airborne AV Patrols & Medical Centers)', 'Los Angeles, California (Night City Medical Center)', '["Field Commander Vance","Chief Medical Officer Sterling"]'::jsonb, '["Paramedic Extraction","Combat Trauma Surgery","Rapid Aerodyne Insertion","Biomonitor Life-Tracking"]'::jsonb, '["Trauma Aerodyne AV-4","Hemostatic Spray Foam","Automated Defibrillators","Smart Submachine Guns"]'::jsonb, '["Any subscriber in good standing (Platinum Plan)"]'::jsonb, '["Anyone impeding medical evacuation or aiming weapons at rescue personnel"]'::jsonb, '', 'Trauma Team is a private paramedical and armed rapid-response service. When a paid subscriber suffers trauma or critical life drops, biometric telemetry dispatches an armored AV-4 staffed by armed paramedics who will shoot through any warzone to retrieve the client.', 'Formed during the violent collapse of public healthcare in the late 20th century, Trauma Team turned medical survival into a luxury subscription tier. Their reputation for relentless extraction at gunpoint is unmatched in urban history.', 'Paramedics deploy in teams of four: two combat surgeons and two heavy suppression guards wielding submachine guns and tactical shotguns. Any combatant within 10 meters who fails to lay face down with weapons holstered is eliminated on sight.', 'When Trauma Team lands, step back 20 paces and keep your hands visible. They will not ask questions before neutralizing perceived obstacles to their client.', '', NULL, '#00e5ff'),
  ('biotechnica', 'BIOTECHNICA', 'The Bio-Architects // Masters of CHOOH2', 'megacorp', 'Re-engineering Nature for Humanity’s Tomorrow.', 'High', 'Global Agricultural & Genetic Monopoly', '', 'Southern Badlands Protein Farms, Regional Biotechnology Labs', 'Rome, Italy (Night City Regional Office, City Center)', '["Nicolo Loggagia (Founder / Geneticist)","Joanne Koch (R&D Director)"]'::jsonb, '["CHOOH2 Synthetic Fuel","Cloning & Organ Printing","Genetically Modified Protein","Synthetic Pathogens"]'::jsonb, '["Bio-Sensors","Synthetic Wheat Hybrids","Immuno-Regenerative Cyberware","Genetic Sequencers"]'::jsonb, '["Petrochem (Distribution partner)","NCPD"]'::jsonb, '["Eco-terrorists","Nomads (over farmland disputes)","Valentinos"]'::jsonb, '', 'Biotechnica is the architect of modern survival. When global fossil fuels vanished and ecological collapse destroyed arable soil, Biotechnica patented synthetic genetically modified wheat (Triticum Vulgaris) that produces CHOOH2, the synthetic grain alcohol powering every engine on the planet.', 'Holding the exclusive worldwide patent on CHOOH2 granted Biotechnica immortal financial royalty. Beneath their clean agricultural facade, however, whistleblowers allege dangerous cloning labs, unauthorized human trials, and synthetic virus weaponization.', 'Biotechnica relies on private contracted security and automated drone perimeters. In high-stakes operations, they deploy corporate fixers and specialized wetware hitmen to erase loose ends without a trace.', 'Contracting for Biotechnica involves handling classified biological canisters and toxic compounds. Never open the cargo without containment seals verified.', '', NULL, '#00ff66'),
  ('petrochem', 'PETROCHEM', 'The Fuel Barons // Petrochemical Powerhouse', 'megacorp', 'Fueling Global Industry at Any Cost.', 'High', 'Global Energy Giant', '', 'Night City Refinery Complex, Industrial District, Badlands Wells', 'Dallas, Texas (Night City Industrial Terminal)', '["CEO Douglas Hunt","VP of Security Karen Cross"]'::jsonb, '["CHOOH2 Refining","Plastics & Synthetic Polymers","Agrochemicals","Pipeline Infrastructure"]'::jsonb, '["Industrial Hazmat Suits","Refinery Defense Drones","High-Temp Thermal Cannons"]'::jsonb, '["Biotechnica (Fuel production agreement)"]'::jsonb, '["SovOil","Aldecaldos (Fuel hijacking skirmishes)"]'::jsonb, '', 'Petroleum Chemicals (Petrochem) is the largest refiner and supplier of synthetic fuel on the planet. Owning millions of acres of farmland across the American Midwest and colossal coastal refineries, Petrochem fuels every automobile, AV, factory, and generator in Night City.', 'Petrochem fought the savage 2nd Corporate War against SovOil over oceanic oilfields and refinery monopolies. The war leveled vast regions of the South Pacific and solidified their cutthroat corporate security doctrines.', 'Refinery security forces are armed for hazardous and flammable combat environments: fire-suppression gear, non-sparking shotguns, ballistic barricades, and heavy automated perimeter turrets.', 'Stealing fuel tankers from Petrochem offers huge black-market payouts, but their pursuit squads track encrypted telemetry beacons across hundreds of miles of highway.', '', NULL, '#ff7700'),
  ('night-corp', 'NIGHT CORP', 'The Ghost of Richard Night // The City Builders', 'megacorp', 'Building and Protecting the Metropolis of the Free.', 'Very High', 'Local Municipal Infrastructure Controller', '', 'Delamain Networks, Maglev Rail, Municipal Power & Water Grids', 'Night City (Night Corp Tower, Center)', '["Miriam Night (Chairwoman)","Clandestine AI Directorate"]'::jsonb, '["Civil Engineering","Subway & Maglev Transit","Public Utilities","Subconscious Mind-Control Netware"]'::jsonb, '["Infrastructure Master-Keys","Netwatch-Evading Data Nodes","Clandestine AI Relays"]'::jsonb, '["Night City Council","Mayor Office"]'::jsonb, '["Netwatch (Suspicious of AI tampering)","Arasaka (Underground corporate struggle)"]'::jsonb, '', 'Founded by Miriam Night following the tragic assassination of city architect Richard Night, Night Corp manages the foundational public works of Night City: power grids, water purification, maglev transit, and civil construction. Beneath their benign municipal public image lies the most secretive research division in the world.', 'While mega-powers wage wars in the streets, Night Corp quietly embeds sensors, fiber-optic surveillance, and classified cognitive behavioral modulators into every skyscraper and transit tunnel built in the city.', 'Night Corp rarely deploys visible armed soldiers; they control the environment itself. Blast doors seal shut, automated defense turrets activate, and target identities are flagged across NCPD networks before intruders even realize they are trapped.', 'If a fixer offers a gig involving Night Corp subway junctions or server nodes, expect ghost-tier Black-ICE and untraceable mental manipulation software.', '', NULL, '#9933ff'),
  ('zetatech', 'ZETATECH', 'The Neural Engineers', 'megacorp', 'Elevating the Neural Interface Beyond Flesh.', 'Moderate', 'Major Tech Innovator', '', 'Arroyo, Charter Hill, Tech Parks', 'Cupertino, California (Night City Tech Center)', '["Dr. Arthur Vance","Elena Vance"]'::jsonb, '["Operating System Sandevistans","Neural Processors","Cyberdecks","Combat Drones"]'::jsonb, '["Zetatech Berserk Mk.4","Zetatech Cyberdeck","Scout Surveillance Quadcopters"]'::jsonb, '["Tech Fixers","Independent Ripperdocs"]'::jsonb, '["Militech (Commercial rivals in drone tech)"]'::jsonb, '', 'Zetatech is an American high-tech computing and wetware hardware firm specializing in neural coprocessors, drone flight computers, and consumer cyberdecks. They hold a massive share of the mid-tier edgerunner and street netrunner market.', 'Formed during the silicon revolution of Northern California, Zetatech carved out a market niche by releasing open-architecture cyberdecks that edgerunners could customize and overclock without voiding factory kernel signatures.', 'Zetatech relies on drone swarms and remote netrunning sentinels. Their security officers use fast reflex cyberware and tactical stun weapons to capture industrial spies alive for counter-interrogation.', 'Ripperdocs swear by Zetatech neural processors for stability. If you want high performance without corporate telemetry phone-home backdoors, Zetatech is a reliable pick.', '', NULL, '#00ddbb'),
  ('kendachi', 'KENDACHI', 'Kenshiri-Adachi // Masters of the Razor', 'megacorp', 'Precision Cutting for the Modern Samurai.', 'High', 'Specialized Weapon Powerhouse', '', 'Watson Industrial Sector, High-End Armories', 'Tokyo, Japan (Night City Showroom)', '["Chairman Adachi","Master Bladesmith Kenjiro"]'::jsonb, '["Monofilament Wire","Vibro-Blades & Katanas","Thermal Particle Weaponry","Exotic Melee Cyberware"]'::jsonb, '["Kendachi Monocutter","Kendachi Dragonvibro Katana","Mantis Blade Upgrades"]'::jsonb, '["Arasaka (Historic component supplier)","Tyger Claws"]'::jsonb, '["Kang-Tao (Market friction)"]'::jsonb, '', 'Kenshiri-Adachi, widely known as Kendachi, is the world’s preeminent manufacturer of high-tech melee weapons, mono-molecular cutting tools, and specialized cyber-enhancements. If an assassin needs a blade that can slice clean through reinforced chassis steel, they purchase Kendachi.', 'With origins dating back to feudal Japanese blacksmithing clans, Kendachi mechanized its master bladecraft in the 21st century by bonding monofilament wire to high-tensile carbon blades under magnetic containment fields.', 'Bodyguards and enforcers wielding Kendachi hardware specialize in blinding close-quarters melee ambushes, utilizing sub-second reflex boosters to dismember foes before firearms can be drawn.', 'Never parry a Kendachi monoblade with ordinary steel or bare cyberarms; the molecular edge will cleave through standard armor plates effortlessly.', '', NULL, '#e60000'),
  ('kiroshi-optics', 'KIROSHI OPTICS', 'The Eyes of Night City', 'megacorp', 'See Tomorrow with Total Clarity.', 'Moderate', 'Global Optical & Cyber-eye Monopoly', '', 'Kabuki, Little China, Japantown Clinics', 'Nagano, Japan (Night City Clinic Towers)', '["CEO Ryoko Kiroshi","Director Matsuoka"]'::jsonb, '["Cyber-eyes & Neural HUDs","Thermal & Threat Sensors","Facial Recognition Systems","Optical Camouflage"]'::jsonb, '["Kiroshi Optics Mk.1 / Mk.2 / Mk.3","Threat Detector Firmware","Target Analysis Shard"]'::jsonb, '["NCPD (Facial database supplier)","Virtually every Ripperdoc clinic"]'::jsonb, '["Scavengers (black-market counterfeiters)"]'::jsonb, '', 'Kiroshi Optics controls an overwhelming monopoly over ocular cyberware and sensory HUD systems. Nearly every citizen, mercenary, and corporate executive in Night City sees the world through Kiroshi glass lenses and biometric retinal displays.', 'Kiroshi rose to market dominance by offering pristine optical clarity with zero surgical rejection rates. Their firmware updates seamlessly overlay city transit maps, weapon reticles, and caller ID feeds directly into the human visual cortex.', 'Kiroshi’s direct security footprint is limited, but their surveillance reach is ubiquitous. Retinal scanners at every door, alleyway camera, and weapon sight report telemetry back to their encrypted servers.', 'Make sure your Kiroshi eye firmware has privacy scamblers installed; unverified firmware updates have been known to feed telemetry directly to NCPD warrant databases.', '', NULL, '#00ffff'),
  ('sovoil', 'SOVOIL', 'The Siberian Colossus', 'megacorp', 'Industrial Dominance Through Raw Petrochemical Might.', 'High', 'Eurasian Energy Sovereign', '', 'Port of Night City Docks, Tanker Terminals', 'Moscow, Neo-Soviet Union', '["Anatoly Tarasov","General Sidorov"]'::jsonb, '["Siberian Oil Extraction","Heavy Diesel Locomotives","Super-Tanker Fleets","Heavy Body Modification"]'::jsonb, '["SovOil Heavy Breaker Shotgun","Synthetic Lubricants","Cyrillic Sub-Processors"]'::jsonb, '["Neo-Soviet Trade Bureau","Russian Fixers"]'::jsonb, '["Petrochem","Militech"]'::jsonb, '', 'SovOil is the colossal state-backed energy and petrochemical conglomerate of the Neo-Soviet Union. Holding immense natural petroleum and shale reserves across Siberia and the Arctic shelf, SovOil conducts aggressive oceanic trade across the globe.', 'SovOil emerged victorious from the Second Corporate War by devastating Petrochem’s offshore drilling platforms, retaining an uncontested energy monopoly across Europe and Northern Asia.', 'SovOil security personnel are heavily built Soviet veterans outfitted with reinforced titanium bone lacing, industrial shock padding, and heavy-caliber automatic shotguns built for blizzard survival.', 'SovOil pays for contracts in gold-backed Eurodollars or raw fuel allotments. They do not tolerate double-agents or corporate leaks.', '', NULL, '#cc0022'),
  ('orbital-air', 'ORBITAL AIR', 'The Gateway to the Stars', 'megacorp', 'Bridging Earth and Low-Orbit Colonies.', 'High', 'Global Aerospace & Orbital Transport Monopoly', '', 'Night City Spaceport, Coastal Launch Facilities', 'Nairobi, Kenya (Night City Spaceport Island)', '["Director Paul Ochieng","Station Commander Dubois"]'::jsonb, '["Suborbital Shuttles","Spaceport Security","Cargo Launch Railguns","Zero-G Cyberware"]'::jsonb, '["Orbital EVA Suits","Recoilless Micro-Jets","Sub-Orbital Ticket Passes"]'::jsonb, '["Highrider Orbital Confederation","Eurobank"]'::jsonb, '["Smugglers","Militech (Airspace jurisdiction disputes)"]'::jsonb, '', 'Orbital Air operates the world’s spaceports, suborbital transport shuttles, and cargo mass-drivers connecting Earth to the Moon colonies, Crystal Palace, and low-orbit manufacturing stations. In Night City, they control the heavily fortified spaceport island off the coast.', 'Headquartered in Kenya along the Earth’s equator for optimal rocket trajectory physics, Orbital Air maintained strict neutrality during the Corporate Wars, ensuring their spaceports remained untouchable neutral zones.', 'Spaceport perimeters are fortified with automated surface-to-air missile batteries, thermal imaging sweeps, and zero-G trained tactical rapid-response squads with magnetic boots and EMP rifles.', 'Entering the Orbital Air spaceport requires genuine corporate credentials or an authentic forged bio-passport. Do not bring unauthorized firearms through the transit security gates.', '', NULL, '#3366ff'),
  ('maelstrom', 'MAELSTROM', 'The Metal-Heads // Cyberpsycho Syndicate', 'gang', 'Strip Away the Weakness of Human Flesh.', 'Extreme', 'Dominant North Watson Warlords', '', 'Northside Industrial District (NID), Kabuki, Totentanz Club', 'All Foods Meatpacking Plant / Totentanz Club', '["Royce (Simon Randall)","Dum Dum","Brick (Former Boss)"]'::jsonb, '["Extreme Cybernetic Modification","Illegal Black-Market Combat Tech","Sub-Machinegun Autofire","Illegal Braindance Snuff"]'::jsonb, '["Custom Optics Clusters (All-Face Implants)","Tech Shotguns","Mantis Blades","Reflex Boosters"]'::jsonb, '["Corrupt Scavenger Rings (Arms deals)"]'::jsonb, '["The Mox","Tyger Claws","Valentinos","NCPD / MaxTac"]'::jsonb, '', 'Maelstrom is an ultra-violent boostergang obsessed with cyberware modification, body transhumanism, and ritualistic cyberpsychosis. Members replace large portions of their skulls with multi-eyed crimson optical clusters and inject combat stims directly into their spinal cords.', 'Forged from the shattered remnants of the Iron Sights and Red Chrome Legion after the 4th Corporate War, Maelstrom carved out a brutal fiefdom in the abandoned factory complexes of Northside Watson. They operate the infamous death-metal meat club, the Totentanz.', 'Maelstromers attack with reckless adrenaline-fueled ferocity. They charge through gunfire with armored dermal plates, wielding heavy tech shotguns and submachine guns while flashing blinding strobe implants to disorient their targets.', 'Never negotiate with Maelstrom without an armed escort. Their mood can swing from calm business to homicidal cyberpsychosis over a single word.', '', NULL, '#ff003c'),
  ('valentinos', 'VALENTINOS', 'Los Valentinos // The Kings of Heywood', 'gang', 'Family, Honor, Faith, and Santa Muerte.', 'High', 'Largest Street Gang in Night City (~6,000 members)', '', 'Heywood (The Glen, Vista Del Rey), Wellsprings', 'El Pinche Pollo / Barrio Chapels of Vista Del Rey', '["Padre (Sebastian Ibarra - Fixer)","Gustavo Orta","Jackie Welles (Former)"]'::jsonb, '["Arms Smuggling","Illegal Street Racing","Lowrider Modification","Protection & Neighborhood Rackets"]'::jsonb, '["Gold-Plated Revolvers","Embroidered Leather Jackets","Santa Muerte Talismans","Reinforced Cyber-Fists"]'::jsonb, '["Heywood Community","Local Street Fixers"]'::jsonb, '["6th Street","Maelstrom","Militech"]'::jsonb, '', 'The Valentinos are one of the oldest and largest street gangs in Night City, commanding thousands of loyal members across Heywood. Deeply rooted in Chicano heritage and devotion to Santa Muerte, they are fiercely protective of their neighborhoods and families.', 'Beginning as a collection of smooth-talking street casanovas in the 2020s, the Valentinos hardened into a formidable criminal syndicate over decades of street wars against corporate encroachment and rival gangs.', 'Valentinos value honor, marksmanship, and close-quarters hand-to-hand combat. They wield high-caliber customized pistols, chrome cyber-limbs with custom gold filigree, and fight with fearless passion for their brothers.', 'If you respect their neighborhood codes and avoid disrespecting their elders or faith, the Valentinos can be trustworthy allies. Disrespect them, and the entire barrio will hunt you down.', '', NULL, '#ffb700'),
  ('sixth-street', '6TH STREET', 'The Patriotic Militia // Red, White & Boom', 'gang', 'Defending the American Dream with Lead and Fire.', 'High', 'Dominant Power in Santo Domingo', '', 'Santo Domingo (Arroyo, Rancho Coronado)', 'Rancho Coronado Warehouse Depot', '["Gunner (Will Hicks)","Rick (Tech Sergeant)"]'::jsonb, '["Military Weapon Modding","Vigilante Protection","Chop Shops & Vehicle Theft","Bootleg Alcohol Stills"]'::jsonb, '["Militech Surplus Assault Rifles","Patriotic Cyberware Camo","Heavy Combat Shotguns"]'::jsonb, '["Militech (Unofficial weapons pipeline)"]'::jsonb, '["Valentinos","Scavengers","NCPD (Jurisdictional friction)"]'::jsonb, '', '6th Street was formed fifty years ago by patriotic war veterans of the 4th Corporate War who took up arms to protect their neighborhoods from local street gangs. Today, however, their noble vigilante ideals have largely degenerated into extortion, racketeering, and illegal gun-running.', 'Tired of police corruption and corporate abandonment, veteran soldiers in Santo Domingo formed neighborhood watch patrols that swelled into an organized paramilitary gang draped in flags, tactical camo, and military surplus.', '6th Street operates like regular army infantry: designated marksmen, heavy suppression machine gunners, tactical cover fire, and defensive perimeter ambushes. They fight with military discipline and battlefield coordination.', 'Do not insult the New United States flag or question their service medals when drinking in Santo Domingo bars. Keep your business strictly professional.', '', NULL, '#3388ff'),
  ('tyger-claws', 'TYGER CLAWS', 'The Yakuza of Japantown', 'gang', 'Discipline, Profit, and Total Control of the Night.', 'Very High', 'Overlords of Night City Nightlife (~5,500 members)', '', 'Westbrook (Japantown, Charter Hill), Little China', 'Clouds (Megabuilding H8) / Clouds Management', '["Hiromi Sato","Jotaro Shobo","Maiko Maeda"]'::jsonb, '["Nightclubs & Brothels","Illegal Braindance Distribution","High-Speed Motorcycle Gangs","Human Trafficking"]'::jsonb, '["Kendachi Katanas & Wakizashis","Tattooed Dermal Armor","Yaiba Kusanagi Sportbikes","Smart Pistols"]'::jsonb, '["Arasaka (Clandestine corporate sponsors)"]'::jsonb, '["The Mox","Maelstrom","Valentinos","Steel Dragons"]'::jsonb, '', 'The Tyger Claws are a ruthless Japanese syndicate controlling the lucrative vice, entertainment, and nightlife districts of Westbrook and Japantown. Easily recognized by their luminous light-emitting cyber-tattoos and racing motorcycles, they maintain close back-channel ties to Arasaka.', 'Originally established in the 2010s as a community defense group for Japanese immigrants in Watson, the Tyger Claws received covert financial and technological backing from Arasaka executives, transforming them into a citywide criminal empire.', 'Tyger Claws strike with blinding speed: motorcycle drive-bys, high-frequency monomolecular katanas, and smart pistols. They prioritize fast evasion cyberware and stealth reflexes over brute armor.', 'Crossing a Tyger Claw lieutenant in Japantown brings the wrath of both the gang and Arasaka corporate security. Tread with extreme discretion in Clouds or Megabuilding H8.', '', NULL, '#00f0ff'),
  ('voodoo-boys', 'VOODOO BOYS', 'The Deep-Net Cryptographers // Blackwall Divers', 'gang', 'Transcend the Blackwall and Survive the Digital Apocalypse.', 'Extreme', 'Supreme Netrunner Enclave in Pacifica', '', 'Pacifica (Coastview, West Wind Estate, Batty’s Hotel)', 'Batty’s Hotel / Pacifica Mall Deep Bunker', '["Maman Brigitte","Placide","Ti Neptune"]'::jsonb, '["Deep-Net Hacking","Blackwall Infiltration","Military Icebreaking","Subdermal Cryogenic Net-Suits"]'::jsonb, '["Military Grade Cyberdecks","Liquid-Nitrogen Cooling Rigs","Autonomous Daemons","Data Shards"]'::jsonb, '["Haitian Diaspora in Pacifica"]'::jsonb, '["Netwatch","Animals","All Corporate Entities"]'::jsonb, '', 'The Voodoo Boys are a secretive, insular netrunner faction composed primarily of Haitian refugees who settled in Pacifica following the climate catastrophe in the Caribbean. Their primary goal is piercing the Blackwall to make contact with rogue autonomous AIs beyond the digital frontier.', 'When corporate investors abandoned Pacifica during the financial crash, the Haitian community established a sovereign off-grid society. The Voodoo Boys turned Pacifica into an impenetrable digital fortress untamed by Netwatch.', 'The Voodoo Boys fight predominantly through the Net. Within seconds of visual contact, their netrunners upload deadly combat daemons—Short Circuit, Synapse Burnout, and Cyberware Malfunction—frying enemies from inside their own nervous systems.', 'The Voodoo Boys view outsiders ("ranyon") purely as disposable pawns to be discarded after use. Never connect to their subnet without isolated personal ICE.', '', NULL, '#9900ff'),
  ('the-mox', 'THE MOX', 'The Protectors of Lizzie’s // Dolls & Outcasts', 'gang', 'Never Again Will We Suffer in Silence.', 'Moderate', 'Regional Protectors of Sex Workers & Marginalized', '', 'Watson (Lizzie’s Bar, Kabuki Outskirts)', 'Lizzie’s Bar, Kabuki', '["Judy Alvarez (Tech Specialist)","Susie Q (Leader)"]'::jsonb, '["Dollhouse Protection","Braindance Editing","Shotgun Ambush Defense","Neon Body Modification"]'::jsonb, '["Modified Carnage Shotguns","Baseball Bats with Razor Wire","Neon Cybernetic Skin"]'::jsonb, '["Independent Joytoys","Mercenaries of Watson"]'::jsonb, '["Tyger Claws","Scavengers","Corrupt Fixers"]'::jsonb, '', 'The Mox are a defensive, self-governing gang formed in memory of Elizabeth "Lizzie" Borden, a strip club owner who fought back against abusive clients. Composed of sex workers, dolls, bouncers, and queer outcasts, they protect marginalized workers from predatory gangs and corporate exploitation.', 'Following the brutal murder of a worker and Lizzie’s subsequent retaliation and death in 2067, street riots broke out. Those inspired by her bravery banded together to ensure street workers would never again face violence alone.', 'The Mox do not seek expansionist turf wars; they defend Lizzie’s Bar with fanatical loyalty. Their combatants wield modified high-impact shotguns, electro-shock clubs, and deploy tactical flashbangs to neutralize aggressors.', 'Lizzie’s Bar is one of the few places in Night City where an edgerunner can relax with a drink without fearing a back-alley shakedown. Treat their staff with respect.', '', NULL, '#ff00aa'),
  ('animals', 'ANIMALS', 'The Meat-Heads // The Juice Beasts', 'gang', 'Raw Biological Prowess Over Cybernetic Crutches.', 'High', 'Bouncers & Pit Fighters Across Night City', '', 'Pacifica (Grand Imperial Mall), Westbrook Gyms, City Docks', 'Grand Imperial Mall, Pacifica', '["Sasquatch (Matilda K. Rose)","Razor Hughes (Champion Boxer)"]'::jsonb, '["Extreme Biosculpting","The \"Juice\" Combat Steroids","Heavy Melee & Boxing","Bouncer & Enforcer Hire"]'::jsonb, '["Giant Kinetic Sledgehammers","Internal Hydraulic Muscle Grafts","Ultra-Heavy LMGs"]'::jsonb, '["Netwatch (Tactical alliance in Pacifica)"]'::jsonb, '["Voodoo Boys","Maelstrom","Scavengers"]'::jsonb, '', 'The Animals reject traditional digital cyberware, neural cyberdecks, and reflex chips, viewing them as crutches for the weak. Instead, they sculpt their human bodies into towering behemoths of bone and muscle through synthetic gene therapy, animal DNA grafting, and experimental steroids called "Juice."', 'Formed in the fighting rings and underground gyms of Night City, the Animals established a hierarchy governed strictly by physical dominance. The strongest fighter commands the pack.', 'Animals charge like freight trains. Their natural dermal density deflects small arms fire, and a single blow from their cybernetically enhanced hydraulic fists or massive sledgehammers can shatter power armor.', 'Do not attempt to grapple or fist-fight an Animal unless you have gorilla arms calibrated to industrial specs. Keep distance and use high-caliber armor-piercing rounds.', '', NULL, '#ff3300'),
  ('scavengers', 'SCAVENGERS', 'The Scavs // Organ & Chrome Harvesters', 'gang', 'Your Chrome Belongs to the Butcher Block.', 'Very High', 'Underground Predators Throughout Night City', '', 'Abandoned Basements, Slums of Watson, Arroyo Garages', 'Mobile Chop-Shops & Butcher Dens', '["Local Cell Butchers (Decentralized Ring)"]'::jsonb, '["Abduction & Human Butchery","Black-Market Cyberware Stripping","Unlicensed Net-Trapping","Russian Military Surplus"]'::jsonb, '["Defibrillator Shocks","Bone Saws & Surgical Scalpels","Rostovic DB-4 Igla Shotgun"]'::jsonb, '["Black-Market Ripperdocs","Corrupt Maelstrom Traders"]'::jsonb, '["Everyone in Night City (Universal enemy of humanity)"]'::jsonb, '', 'The Scavengers are the most reviled group in Night City. Operating in decentralized cells, they kidnap unsuspecting citizens, tourists, and wounded mercenaries to violently slice out their valuable implants and organs for resale on the black market.', 'Originating from organized Russian human-trafficking syndicates, the Scavs proliferated across Night City’s lawless outskirts. They have no ideology, no honor code, and no political aspirations—only brutal financial greed.', 'Scavs prefer ambush tactics: EMP traps, tranquilizer darts, and sudden overwhelm. Once engaged, they fight dirtily with flash grenades, serrated surgical blades, and rusty Soviet-era automatic weapons.', 'If captured by Scavengers, you have minutes before the surgical tools arrive. Carry hidden panic beacon cyberware and never travel alone through unlit alleys in Kabuki.', '', NULL, '#aa0000'),
  ('barghest', 'BARGHEST', 'The Dogs of Hansen // Dogtown Military Dictatorship', 'gang', 'In Dogtown, Colonel Hansen Is Law.', 'Extreme', 'Absolute Rulers of Dogtown (Pacifica Enclave)', '', 'Dogtown (EBM Petrochem Stadium, Black Sapphire)', 'Black Sapphire / Luxor High Wellness Resort', '["Colonel Kurt Hansen","Bennett","Jago"]'::jsonb, '["Black-Market Military Hardware","Artillery & Heavy Anti-Air Defense","Contraband Smuggling","Urban Warfare"]'::jsonb, '["Modified Militech Lexington","Barghest Camo Plate Armor","Autonomous Attack Drones"]'::jsonb, '["International Arms Cartels"]'::jsonb, '["NUSA","Militech","Arasaka","Pacifica Gangs"]'::jsonb, '', 'BARGHEST is a private military junta commanding the walled-off combat zone of Dogtown. Founded by rogue Militech officer Colonel Kurt Hansen after the Unification War, BARGHEST operates as both the despotic government and military police of the most dangerous district in North America.', 'During the Unification War, Hansen refused to surrender his Pacifica enclave when the peace treaty was signed. He sealed the perimeter with concrete blast walls and anti-aircraft cannons, declaring Dogtown a tax-free haven for black-market arms dealers and corporate defectors.', 'BARGHEST troops are seasoned professional soldiers equipped with customized military-grade rifles, heavy kinetic barriers, combat exoskeletons, and heavily armed gunships. They operate with brutal tactical precision.', 'Dogtown has no NCPD jurisdiction and no corporate laws. If you run afoul of BARGHEST checkpoints, your body will end up dumped in the Pacifica ditch before sunrise.', '', NULL, '#00cc66'),
  ('aldecaldos', 'ALDECALDOS', 'The Nomad Family // Badlands Freeborn', 'gang', 'Family Above All Else.', 'Moderate', 'Leading Nomad Nation in the Southwest Badlands', '', 'Southern Badlands, Rocky Ridge, Highway 101', 'Mobile Camp (Rocky Ridge / Badlands Windmills)', '["Saul Bright","Panam Palmer","Cassidy"]'::jsonb, '["Long-Haul Smuggling","Custom Off-Road Vehicle Fabrication","Sniper Reconnaissance","Heavy Transports"]'::jsonb, '["Overwatch Sniper Rifle","Heavy Off-Road Buggies","Kevlar Duster Coats","Nomad Comm-Rigs"]'::jsonb, '["Nomad Nation Bakkers","Independent Smugglers"]'::jsonb, '["Wraiths (Raffen Shiv)","Petrochem","Militech Patrols"]'::jsonb, '', 'The Aldecaldos are one of the founding clans of the Nomad Nation, boasting tens of thousands of members roaming the North American highways. Bound by unbreakable family loyalty, they run transport convoys, salvage operations, and high-stakes smuggling runs through the Badlands.', 'Founded in Los Angeles by Juan Aldecaldo during the economic collapse of the late 20th century, the family led dispossessed urban refugees into the deserts to forge an independent lifestyle free from corporate tyranny.', 'Nomads are master marksmen and motorized combat veterans. They use long-range sniper rifles, coordinated vehicular flanking maneuvers, and vehicle-mounted machine gun turrets with supreme desert agility.', 'The Aldecaldos are honest folk who live by their word. If you earn the trust of their leaders, they will back you with armored convoys and sniper cover until the bitter end.', '', NULL, '#ff8800'),
  ('wraiths', 'WRAITHS', 'Raffen Shiv // The Badlands Butchers', 'gang', 'No Clan. No Law. Take What You Kill.', 'Very High', 'Desert Highway Ambushers', '', 'Northern Badlands, Abandoned Mines, Toxic Waste Flats', 'Old Regional Mine Complex, Northern Badlands', '["Nash (Ghost)","Outcast Warlords"]'::jsonb, '["Highway Piracy","Convoys Ambush","Custom V8 Armored Death-Machines","Desert Guerrilla Raids"]'::jsonb, '["Spiked Off-Road Trucks","Heavy Tech Sniper Rifles","Barbed Wire Armor"]'::jsonb, '["Corrupt Fixers (Ghost shipments)"]'::jsonb, '["Aldecaldos","Militech","All Highway Travelers"]'::jsonb, '', 'The Wraiths are Raffen Shiv—outcasts, murderers, and criminals who were cast out of the legitimate Nomad clans for violating the tribal honor codes. They roam the desolate Badlands in heavily armed spiked death-vehicles, ambushing supply convoys and slaughtering travelers.', 'As the Nomad nations grew, those who committed unforgivable atrocities—rape, betrayal, and murder—were stripped of their clan name and exiled into the radioactive desert. These rejects banded together to form the Wraiths.', 'Wraiths attack in swarms of high-speed armored buggies armed with mounted machine guns and rocket tubes. They encircle their prey, disabling engines before executing all survivors without mercy.', 'Never break down on Highway 101 at night. If you spot dust clouds on the horizon accompanied by modified V8 engine roars, chamber your heaviest rounds immediately.', '', NULL, '#aa2200'),
  ('nc-police-maxtac', 'NCPD & MAXTAC', 'Night City Law Enforcement // Maximum Force Tactical Division', 'gang', 'To Protect and Serve (Subject to Corporate Budget Allocations).', 'Extreme', 'Official Municipal Enforcers', '', 'All Night City Districts (Precincts 1 through 12)', 'NCPD Headquarters, Downtown', '["Commissioner Sullivan","Captain Melissa Rory (MaxTac Prime)"]'::jsonb, '["Cyberpsycho Containment","Riot Suppression","Armored SWAT Insertion","Heavy Shock Weaponry"]'::jsonb, '["MaxTac Thermal Mantis Blades","NCPD Heavy Enforcer Armor","EMP Grenades","NCPD Cruiser AVs"]'::jsonb, '["City Council","Arasaka (Contract patrons)"]'::jsonb, '["All Street Gangs","Cyberpsychos","Scavengers"]'::jsonb, '', 'The Night City Police Department is chronically underfunded, overworked, and deeply corrupt. However, when an individual succumbs to cyberpsychosis and goes on a rampage, the city unleashes MaxTac (Maximum Force Tactical Division), an elite squad composed largely of rehabilitated, lethal cyberpsychos.', 'Privatized and subjected to corporate budget cuts throughout the 2000s, ordinary beat cops rarely intervene in gang shootouts unless civilian casualties threaten corporate property. MaxTac, by contrast, responds with catastrophic, unrestrained lethal force.', 'Standard beat cops flee heavy fire, but MaxTac deploys in armored AVs equipped with military Sandevistan reflex warps, thermal mantis blades, and EMP cannons. They do not take prisoners.', 'If your bounty triggers a 4-star warrant and MaxTac AV sirens echo in the sky, do not attempt to stand your ground. Find an underground access hatch or off-grid safehouse immediately.', '', NULL, '#0066ff')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  alias = EXCLUDED.alias,
  category = EXCLUDED.category,
  creed = EXCLUDED.creed,
  threat_level = EXCLUDED.threat_level,
  influence_level = EXCLUDED.influence_level,
  territory = EXCLUDED.territory,
  headquarters = EXCLUDED.headquarters,
  leaders = EXCLUDED.leaders,
  specialties = EXCLUDED.specialties,
  signature_gear = EXCLUDED.signature_gear,
  allies = EXCLUDED.allies,
  enemies = EXCLUDED.enemies,
  overview = EXCLUDED.overview,
  history = EXCLUDED.history,
  tactical_profile = EXCLUDED.tactical_profile,
  edgerunner_advisory = EXCLUDED.edgerunner_advisory,
  accent_color = EXCLUDED.accent_color;

-- ----------------------------------------------------------------------------
-- 2. CAMPAIGN-SCOPED HYBRID FACTIONS & ORGANIZATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_factions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  source_default_id text REFERENCES public.default_factions(id) ON DELETE SET NULL,
  entry_kind text NOT NULL DEFAULT 'custom' CHECK (entry_kind IN ('default_linked', 'customized', 'custom')),
  is_active_in_campaign boolean NOT NULL DEFAULT true,
  name text NOT NULL,
  alias text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'faction' CHECK (category IN ('megacorp', 'gang', 'organization', 'faction')),
  creed text NOT NULL DEFAULT '',
  threat_level text NOT NULL DEFAULT 'Moderate' CHECK (threat_level IN ('Low', 'Moderate', 'High', 'Very High', 'Extreme')),
  influence_level text NOT NULL DEFAULT '',
  reputation text NOT NULL DEFAULT '',
  territory text NOT NULL DEFAULT '',
  headquarters text NOT NULL DEFAULT '',
  leaders jsonb NOT NULL DEFAULT '[]'::jsonb,
  specialties jsonb NOT NULL DEFAULT '[]'::jsonb,
  signature_gear jsonb NOT NULL DEFAULT '[]'::jsonb,
  allies jsonb NOT NULL DEFAULT '[]'::jsonb,
  enemies jsonb NOT NULL DEFAULT '[]'::jsonb,
  affiliations text NOT NULL DEFAULT '',
  overview text NOT NULL DEFAULT '',
  history text NOT NULL DEFAULT '',
  tactical_profile text NOT NULL DEFAULT '',
  edgerunner_advisory text NOT NULL DEFAULT '',
  additional_info text NOT NULL DEFAULT '',
  image_url text,
  accent_color text NOT NULL DEFAULT '#ff003c',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_factions_default_link
  ON public.campaign_factions (campaign_id, source_default_id)
  WHERE source_default_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_campaign_factions_lookup
  ON public.campaign_factions (campaign_id, is_active_in_campaign, category);

CREATE OR REPLACE FUNCTION public._touch_campaign_factions_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_campaign_factions ON public.campaign_factions;
CREATE TRIGGER trg_touch_campaign_factions
  BEFORE UPDATE ON public.campaign_factions
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_factions_updated_at();

-- ----------------------------------------------------------------------------
-- 3. STORAGE BUCKET FOR FACTION IMAGES (idempotent, non-fatal fallback)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('faction-images', 'faction-images', true)
  ON CONFLICT (id) DO UPDATE SET public = true;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Campaign faction images are publicly readable'
  ) THEN
    CREATE POLICY "Campaign faction images are publicly readable"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'faction-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Authenticated users can upload faction images'
  ) THEN
    CREATE POLICY "Authenticated users can upload faction images"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'faction-images');
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY POLICIES (Non-recursive, campaign-isolated)
-- ----------------------------------------------------------------------------
ALTER TABLE public.default_factions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_factions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "default_factions_read_authenticated" ON public.default_factions;
CREATE POLICY "default_factions_read_authenticated"
  ON public.default_factions FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "campaign_factions_select_members" ON public.campaign_factions;
CREATE POLICY "campaign_factions_select_members"
  ON public.campaign_factions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR campaign_factions.is_active_in_campaign = true
        )
    )
  );

DROP POLICY IF EXISTS "campaign_factions_insert_gm_only" ON public.campaign_factions;
CREATE POLICY "campaign_factions_insert_gm_only"
  ON public.campaign_factions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

DROP POLICY IF EXISTS "campaign_factions_update_gm_only" ON public.campaign_factions;
CREATE POLICY "campaign_factions_update_gm_only"
  ON public.campaign_factions FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

DROP POLICY IF EXISTS "campaign_factions_delete_gm_only" ON public.campaign_factions;
CREATE POLICY "campaign_factions_delete_gm_only"
  ON public.campaign_factions FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_factions.campaign_id
        AND cm.user_id = auth.uid()
        AND lower(trim(cm.role)) = 'gm'
    )
  );

-- ----------------------------------------------------------------------------
-- 5. SECURITY DEFINER GM HELPER & FACTION / CAMPAIGN SETTINGS RPCS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._require_campaign_gm(p_campaign_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_campaign_id IS NULL THEN
    RAISE EXCEPTION 'Campaign identifier is required.';
  END IF;

  SELECT cm.role INTO v_role
  FROM public.campaign_members cm
  WHERE cm.campaign_id = p_campaign_id
    AND cm.user_id = v_uid;

  IF lower(trim(COALESCE(v_role, ''))) <> 'gm' THEN
    RAISE EXCEPTION 'Only the Game Master of this campaign can perform this action.';
  END IF;

  RETURN v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_default_faction_to_campaign(
  p_campaign_id uuid,
  p_default_id text
)
RETURNS public.campaign_factions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid;
  v_def public.default_factions%ROWTYPE;
  v_res public.campaign_factions%ROWTYPE;
BEGIN
  v_uid := public._require_campaign_gm(p_campaign_id);

  SELECT * INTO v_def
  FROM public.default_factions df
  WHERE df.id = trim(COALESCE(p_default_id, ''));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Default faction "%" not found.', p_default_id;
  END IF;

  INSERT INTO public.campaign_factions (
    campaign_id, source_default_id, entry_kind, is_active_in_campaign,
    name, alias, category, creed, threat_level, influence_level, reputation,
    territory, headquarters, leaders, specialties, signature_gear, allies, enemies,
    affiliations, overview, history, tactical_profile, edgerunner_advisory,
    additional_info, image_url, accent_color, created_by
  ) VALUES (
    p_campaign_id, v_def.id, 'default_linked', true,
    v_def.name, v_def.alias, v_def.category, v_def.creed, v_def.threat_level, v_def.influence_level, v_def.reputation,
    v_def.territory, v_def.headquarters, v_def.leaders, v_def.specialties, v_def.signature_gear, v_def.allies, v_def.enemies,
    v_def.affiliations, v_def.overview, v_def.history, v_def.tactical_profile, v_def.edgerunner_advisory,
    v_def.additional_info, v_def.image_url, v_def.accent_color, v_uid
  )
  ON CONFLICT (campaign_id, source_default_id) WHERE source_default_id IS NOT NULL
  DO UPDATE SET is_active_in_campaign = true
  RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_campaign_faction_default(
  p_campaign_id uuid,
  p_faction_id uuid
)
RETURNS public.campaign_factions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cf public.campaign_factions%ROWTYPE;
  v_def public.default_factions%ROWTYPE;
  v_res public.campaign_factions%ROWTYPE;
BEGIN
  PERFORM public._require_campaign_gm(p_campaign_id);

  SELECT * INTO v_cf
  FROM public.campaign_factions cf
  WHERE cf.id = p_faction_id AND cf.campaign_id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign faction entry not found.';
  END IF;

  IF v_cf.source_default_id IS NULL THEN
    RAISE EXCEPTION 'Custom-created entries have no default reference to restore.';
  END IF;

  SELECT * INTO v_def
  FROM public.default_factions df
  WHERE df.id = v_cf.source_default_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Original default faction record no longer exists.';
  END IF;

  UPDATE public.campaign_factions
  SET
    entry_kind = 'default_linked',
    is_active_in_campaign = true,
    name = v_def.name,
    alias = v_def.alias,
    category = v_def.category,
    creed = v_def.creed,
    threat_level = v_def.threat_level,
    influence_level = v_def.influence_level,
    reputation = v_def.reputation,
    territory = v_def.territory,
    headquarters = v_def.headquarters,
    leaders = v_def.leaders,
    specialties = v_def.specialties,
    signature_gear = v_def.signature_gear,
    allies = v_def.allies,
    enemies = v_def.enemies,
    affiliations = v_def.affiliations,
    overview = v_def.overview,
    history = v_def.history,
    tactical_profile = v_def.tactical_profile,
    edgerunner_advisory = v_def.edgerunner_advisory,
    additional_info = v_def.additional_info,
    image_url = v_def.image_url,
    accent_color = v_def.accent_color
  WHERE id = v_cf.id AND campaign_id = p_campaign_id
  RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_campaign_settings(
  p_campaign_id uuid,
  p_name text,
  p_description text DEFAULT NULL,
  p_regenerate_join_code boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_name text := trim(COALESCE(p_name, ''));
  v_clean_desc text := NULLIF(trim(COALESCE(p_description, '')), '');
  v_new_code text;
  v_updated public.campaigns%ROWTYPE;
BEGIN
  PERFORM public._require_campaign_gm(p_campaign_id);

  IF length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Campaign name must be at least 2 characters.';
  END IF;

  IF p_regenerate_join_code THEN
    v_new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  END IF;

  UPDATE public.campaigns
  SET
    name = v_clean_name,
    description = COALESCE(v_clean_desc, ''),
    join_code = CASE WHEN p_regenerate_join_code THEN v_new_code ELSE join_code END
  WHERE id = p_campaign_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found.';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'id', v_updated.id,
    'name', v_updated.name,
    'description', v_updated.description,
    'join_code', v_updated.join_code
  );
END;
$$;

GRANT SELECT ON TABLE public.default_factions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_factions TO authenticated;

REVOKE ALL ON FUNCTION public._require_campaign_gm(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_default_faction_to_campaign(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_campaign_faction_default(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_campaign_settings(uuid, text, text, boolean) TO authenticated;
