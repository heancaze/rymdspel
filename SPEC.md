# SPEC.md – version 1 (MVP)

## 1. Vision
Ett kallt, ekonomiskt sci-fi-spel i ett enda solsystem. Spelaren bryter malm, raffinerar, tillverkar utrustning, handlar, strider mot pirater och tränar färdigheter. Allt går i riktig tid (minuter), spelas med en hand i stående läge på telefon, och körs helt i webbläsaren utan server.

**Utanför v1:** multiplayer, fraktioner/rykte, slutmål/berättelse, fler solsystem, ljud, molnsparning.

## 2. Grundregler
- Enspelare, all logik i klienten. Sparas lokalt.
- Tid: riktig tid. Varje order har `startAt` och `endAt` (absoluta tidsstämplar).
- Tre parallella spår: **skeppsorder** (1 åt gången), **färdighetsträning** (1 åt gången), **tillverkningsjobb** (1 åt gången).
- **Offline:** när appen är stängd körs pågående order klart men inget nytt startar. Vid öppning avgörs allt med `endAt ≤ now` i tidsordning (resa, mining, strid, träning, tillverkning). Resultatet visas i en händelselogg. Marknaden simuleras framåt, max 48 h.
- Valuta: Cr (credits). Startkapital 2 000 Cr.
- Förlust: skepp och last förstörs, pengar behålls. Lager på stationer är säkert.

## 3. Värld: 10 platser
Typer: **S** station (full marknad, docka, raffinering, tillverkning, uppdrag, reparation, fitting), **P** planet (kolonimarknad, uppdrag), **B** asteroidbälte (mining), **Z** farlig zon (mining, pirater).

| id | namn | typ | innehåll |
|---|---|---|---|
| helios | Helios Station | S | hemstation |
| vega | Vega Hub | S | |
| aurelia | Aurelia | P | |
| brisa | Brisa | P | |
| corvus | Corvus | P | |
| alfa | Alfabältet | B | Ferrit, Silikat |
| beta | Betabältet | B | Ferrit, Silikat, lite Kuprit |
| gamma | Gammabältet | B | Silikat, Kuprit |
| roda | Röda Klyftan | Z | rik Kuprit, pirater lätt/medel |
| skugg | Skuggfältet | Z | Zyrium, Kuprit, pirater medel/tung |

**Rutter** (minuter vid fart 1.0): helios–alfa 3, helios–aurelia 4, helios–roda 4, alfa–beta 4, aurelia–beta 5, beta–vega 5, roda–vega 4, vega–brisa 5, brisa–gamma 4, vega–corvus 9, beta–skugg 6, skugg–corvus 5, gamma–corvus 4.
Restid = rutt ÷ skeppets fart. Genvägar via farliga zoner är snabbare men riskfyllda (helios→vega: säkert via alfa/beta 12 min, genväg via Röda Klyftan 8 min).

## 4. Resurser och varor
- **Malm** (1 m³/st): Ferrit 10 Cr, Silikat 18, Kuprit 30, Zyrium 80 (basvärde).
- **Raffinering** (station, direkt): 1 malm → 0,7 komponent (färdighet Raffinering höjer till max 0,9).
- **Komponenter** (0,5 m³/st): Stålplåt 18 Cr (Ferrit), Kiselchip 32 (Silikat), Kopparspole 54 (Kuprit), Zyriumkärna 144 (Zyrium).
- **Moduler** (0,5 m³): tillverkas på station av komponenter, tid 2–15 min, marknadspris ≈ 1,3 × materialvärde.
- Varje station har eget lager (spelarens saker). Last bärs i skeppets lastrum.

## 4b. Mining
Order: välj bälte/zon, varaktighet (5/15/30/60 min eller "fyll lastrum"). Utbyte = `malm/min` från verktygsmoduler × bältets mix × färdighetsbonus. Slutar när tiden gått eller lastrummet är fullt. I farlig zon görs en bakhållskontroll per påbörjad 10 min.

## 5. Skepp (3)
| skepp | skrov | sköld | energi | yta | slots (Vapen/Försvar/System/Verktyg) | last m³ | fart | pris | krav |
|---|---|---|---|---|---|---|---|---|---|
| Prospektor | 100 | 50 | 40 | 30 | 1/1/1/2 | 100 | 1.0 | 5 000 | – (startskepp) |
| Korvett | 200 | 150 | 70 | 50 | 3/2/1/1 | 40 | 1.3 | 25 000 | Korvettpilot 1 |
| Transportör | 150 | 80 | 50 | 60 | 0/2/2/0 | 500 | 0.7 | 18 000 | Transportpilot 1 |

Startutrustning: Prospektor med Miningslaser I + Pulslaser. Spelaren kan äga flera skepp (förvaras på stationer), bara ett är aktivt.

## 6. Fitting
Modul får monteras om: rätt slottyp ledig, summa **Energi** ≤ skeppets energi, summa **Yta** ≤ skeppets yta, och färdighetskrav uppfyllt. Fitting görs bara på station. Appen visar två staplar (energi, yta) och blockerar ogiltiga val med förklaring.

## 6b. Moduler (15)
E = energi, Y = yta. Recept: S Stålplåt, K Kiselchip, C Kopparspole, Z Zyriumkärna.

| modul | slot | E | Y | effekt | recept | krav |
|---|---|---|---|---|---|---|
| Pulslaser | Vapen | 8 | 5 | 12 skada/tick | 8S 4K | Strid 1 |
| Missilstart | Vapen | 10 | 7 | 18 skada/tick, ignorerar 50 % sköld | 6S 6K 2C | Strid 2 |
| Railgun | Vapen | 15 | 8 | 25 skada/tick | 6S 8K 4C | Strid 3 |
| Plasmakanon | Vapen | 22 | 10 | 40 skada/tick | 10K 8C 3Z | Strid 5 |
| Sköldförstärkare | Försvar | 6 | 4 | +60 sköld | 5S 6K | Försvar 1 |
| Pansarplatta | Försvar | 2 | 6 | +80 skrov | 12S 2K | Försvar 1 |
| Reparationsenhet | Försvar | 8 | 5 | +6 sköld/tick | 4S 6K 3C | Försvar 3 |
| Ablativt pansar | Försvar | 3 | 7 | +50 skrov, −10 % inkommande skada | 10S 4C | Försvar 4 |
| Lastexpander | System | 2 | 6 | +50 % lastrum | 10S 2K | Navigation 1 |
| Motorbooster | System | 6 | 4 | +20 % fart | 6S 4K 2C | Navigation 2 |
| Reaktorbooster | System | 0 | 4 | +15 energi | 8K 4C | Skeppsteknik 2 |
| Skanner | System | 5 | 3 | −30 % bakhållschans, visar zonrisk | 4K 4C | Navigation 3 |
| Miningslaser I | Verktyg | 5 | 4 | 4 malm/min | 6S 2K | Mining 1 |
| Miningslaser II | Verktyg | 9 | 5 | 8 malm/min | 6S 6K 4C | Mining 3 |
| Yieldmodul | Verktyg | 4 | 4 | +15 % malm | 4K 4C 1Z | Mining 4 |

## 7. Marknad
Handelsplatser: 2 stationer (allt) och 3 planeter (köper/säljer bara malm och komponenter). Moduler handlas bara på stationer.
- Pris = `bas × clamp(1 + 0,5 × (mål − lager) / mål, 0,5, 2,0)`.
- Spelaren **köper** till pris × (1 + spread), **säljer** till pris × (1 − spread). Spread startar 5 %, Handel minskar den 1 %-enhet/nivå.
- Lager påverkas direkt av spelarens köp/sälj (±antal).
- NPC-simulering var 10:e minut: `lager += (mål − lager) × 0,05 + brus` (seedad slump, brus ±5 % av mål).
- Varje plats har eget `mål` per vara i `locations.json`, så arbitrage mellan platser uppstår.

## 8. Strid (automatisk, tickbaserad)
Utlöses av bakhåll (reser genom/anländer till Z, eller mining i Z) eller uppdrag av typ Jakt.
- **Bakhållschans** per passage/kontroll: Röda Klyftan 50 %, Skuggfältet 70 %. Skanner −30 % (relativt). Eskort −50 % (relativt).
- **Piratmotstånd** (skrov/sköld/skada per tick): Lätt 80/40/8, Medel 150/100/14, Tung 300/200/24. Bounty: 150 / 400 / 900 Cr.
- Roda: 1–2 Lätt/Medel. Skugg: 1–2 Medel/Tung.
- **Tick:** båda sidor skjuter samtidigt, träff 90 % (+2 % per Taktik-nivå). Skada tas av sköld först, sedan skrov. Reparationsenhet läker sköld. Spelarens skada per tick = summan av vapenmodulernas skada × (1 + 5 % × Strid-nivå).
- **Taktik** (väljs före resan/miningen, standard Balanserad): Aggressiv (+20 % egen skada, +10 % inkommande), Defensiv (−15 % egen skada, −20 % inkommande), Reträtt vid X % skrov (Taktik 2): lyckas med 50 % + fartskillnad, då överlever spelaren men tappar halva lasten.
- **Eskort**: kostar 400 Cr per resa, gör 10 skada/tick.
- **Seger:** bounty + chans på komponentbyte. **Förlust:** skeppet och lasten förstörs. Spelaren får ett gratis Prospektor med Miningslaser I vid Helios (utan Pulslaser). Pengar och lager behålls.
- Striden avgörs direkt av `advance`, loggas tick för tick och visas som sammanfattning.

## 9. Färdigheter (12, nivå 1–5)
Träningstid nivå n = 10 min × 3^(n−1) (totalt ca 20 h till nivå 5). En färdighet tränas åt gången. En påbörjad träning slutförs även offline, nästa startas manuellt.

| färdighet | effekt per nivå |
|---|---|
| Mining | +5 % malm |
| Raffinering | +4 %-enheter utbyte (0,7 → 0,9) |
| Tillverkning | −5 % tillverkningstid |
| Handel | −1 %-enhet spread |
| Förhandling | +5 % uppdragsbelöning |
| Strid | +5 % skada, låser vapen |
| Taktik | +2 % träff. Nivå 1: Aggressiv/Defensiv, nivå 2: Reträtt |
| Försvar | +5 % sköld och skrov, låser försvarsmoduler |
| Navigation | +3 % fart, låser systemmoduler |
| Skeppsteknik | +3 % energi och yta |
| Korvettpilot | låser Korvett (nivå 1) |
| Transportpilot | låser Transportör (nivå 1) |

## 10. Uppdrag
Anslagstavla på varje station och planet, högst 5 aktiva uppdrag totalt, nya genereras var 30:e minut (seedad). Typer: **Leverans** (flytta x komponenter till plats, tidsgräns), **Brytning** (lämna x malm), **Jakt** (besegra n pirater i zon). Belöning = `uppskattat värde × 1,25 + riskbonus` (Cr), ibland komponenter. Förhandling ger +5 %/nivå. Misslyckat/utgånget uppdrag ger inget straff.

## 11. Gränssnitt (stående, 360×640 baseline)
- Topprad: Cr, aktuell plats, aktiv order med nedräkning.
- Bottennavigation, 5 flikar: **Karta**, **Skepp**, **Marknad**, **Färdigheter**, **Uppdrag**.
- Karta (canvas): noder och rutter. Tryck på nod → bottenpanel med åtgärder (Res hit, Bryt, Handla, Docka). Ruttval: Snabbast/Säkrast, visar tid och risk, eskort-reglage.
- Skepp: fitting med energi- och ytstaplar, lager, raffinering, tillverkning.
- Introduktion (6 steg): bryt i Alfa, res till Helios, raffinera, sälj, köp en modul, starta en färdighet.
- Händelselogg vid öppning efter frånvaro.
- Spara: autospar vid varje ändring (localStorage `save.v1`, innehåller `version` + migrering), exportera/importera sparfil som `.json`, importen valideras.
- Text från `sv.json` (nyckelbaserad, förberett för engelska).

## 12. Teknisk modell (kompakt)
`GameState`: `version, now, rngState, credits, ships[], activeShipId, location, stationStock{stationId:{itemId:qty}}, market{locId:{itemId:{stock}}}, skills{id:{level}}, jobs{shipOrder,skillJob,buildJob}, missions[], log[]`.
Actions: `startTravel, startMining, dock, refine, startBuild, fitModule, buy, sell, startSkill, acceptMission, setTactic, hireEscort`.

## 13. Bygglista (en uppgift i taget, varje med tester)
| # | uppgift | klart när |
|---|---|---|
| M0 | Vite+Preact+TS-skelett, PWA, publicering på GitHub Pages | tom app öppnas på telefonen via URL |
| M1 | Datafiler + typer + `sv.json` för alla varor, skepp, moduler, platser | JSON valideras av test |
| M2 | State, tidsmodell, `advance`, seedad RNG, spar/ladda/export/import | offline-catchup-test grönt |
| M3 | Karta + resor + ruttval | resa genomförs även efter omladdning |
| M4 | Mining + lager + lastrum | malm hamnar i lastrum, kan lämnas på station |
| M5 | Marknad + NPC-simulering | köp/sälj ändrar pris, 48 h catchup fungerar |
| M6 | Raffinering + tillverkning | recept följs, jobb slutförs offline |
| M7 | Skepp + fitting | ogiltig fitting blockeras med orsak |
| M8 | Risk + strid + förlust + eskort | stridstest med fast seed ger samma utfall |
| M9 | Färdigheter | träning, bonusar och krav fungerar |
| M10 | Uppdrag | alla tre typer går att slutföra |
| M11 | Introduktion, händelselogg, polering, prestandakontroll | bundle ≤ 200 KB gzip, spelbart i stående läge |

## 14. Balansmål (justera i `data/*.json` efter test)
- Första timmen ger ca 2 000–3 000 Cr.
- Första Korvetten efter ca 8 timmars spel.
- Prospektor med en Pulslaser vinner mot Lätt pirat, förlorar mot Medel. Korvett med tre Pulslaser klarar Medel men är nära gränsen mot Tung.
