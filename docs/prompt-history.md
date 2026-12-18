# Prompt history

Every prompt used to build Pizza Panic, in order. Append new entries at the bottom and never change existing ones.

## Scaffold apps and packages

1. > maak apps/web obv `vp create react-router`, verwijder defaults, voeg shadcn toe, maak ssr false
2. > voeg sidebar to met link bestellingen en route orders
3. > maak packages/shared aan met ping rpc contract, maak apps/server obv effect rpc, maak minimaal demo component in web dat rpc gebruikt, houd minimaal

## Order form and persistence

1. > maak voeg bestelling knop toe op order page, deze knop opent modal met formulier, hierin kunnen naw gevens worden ingevuld + pizzas worden geselecteerd, men selecteerd pizza door op knop te drukken, dan hoogt nummer op knop op, men kan pizza er af halen door op min knop te drukken, sla gegevens nog niet op
2. > ik wil de volgende pizzas: K-Fire, Frost Bite, Sour Shock, Garlic Attack, Cheese Overload, Black Dragon
3. > verwijder pong component
4. > update formulier obv https://ui.shadcn.com/docs/forms/react-hook-form, gebruik effect schema om te valideren
5. > dit mag weg (de "Klant" legend in het formulier)
6. > ik wil de bestelling opslaan in postgres, maak docker compose aan, voeg endpoint toe op rpc, geef advies voor schema in drizzle en advies mbt migratie
7. > voeg drizzle scripts toe aan package json

## Order overview

1. > op order scherm maak `An overview of all orders that can be filtered by status.` maak list obv https://ui.shadcn.com/docs/components/base/data-table
2. > zorg dat items gepagineerd opgehaald kunnen worden
3. > maak seed script voor orders en zorg dat migraties automatisch draaien via drizzle
4. > maak seed script aan in root package.json

## Order detail

1. > maak `A detail page per order where the status can be changed.` gebruik orders/:orderId als pad, maak rpc om individuele order op te halen en een om status aan te passen

## Move stranded order detail to main

1. > deze branch is blijven hangen, kun je zorgen dat alles op main gezet word behalve [Order Status Max Duration Alerts]

## Stuck order signal

1. > maak `A signal on orders that stay too long in the same status.` dit betekend dat elke status een maximale duur mag hebben. stel vragen dit op te lossen, bouw nog niks
2. > bouw (ontvangen 10 min, in de oven 15 min, onderweg 30 min; geen drempel voor bezorgd en verbrand; waarschuwing bij 80% en te lang bij 100%; client berekent het signaal en ververst elke 10 seconden; component voor overzicht en detailpagina)

## Kitchen page

1. > maak een keuken pagina waarin een lijst staat met alle orders die gebakken moeten worden. stel vragen als dingen onduidelijk zijn (ontvangen + verbrand; alleen lijst; verbrande eerst, dan oudste)
2. > ik wil dat er een singal vanuit server gestuurd word als er een order word toegevoegd of als er een status veranderd, dan moet de lijst verversen, stel vragen als dingen onduidelijk zijn (alle schermen; alleen "er is iets gewijzigd")

## Kitchen ovens

1. > maak `Four ovens: an order is baked in a specific oven, and an oven holds one order at a time. Orders wait in a queue when all ovens are busy.` ik wil op de keuken pagina 4 ovens boven de lijst, op de lijst zit een knop om te bakken, op de oven zit een knop klaar of verbrand. stel vragen als dingen niet duidelijk zijn (klaar gaat naar onderweg; oven zelf kiezen)
2. > graag 1 knop bakken en kies dan eerste vrij oven

## Courier screen

1. > maak een bezorgscherm, 12 bezorgers die geseed worden, klik op een bezorger voor zijn lijst, gebakken order wordt automatisch aan een bezorger gekoppeld, bezorger ziet alleen eigen orders. stel vragen als dingen onduidelijk zijn (meerdere orders tegelijk; koppelen aan bezorger met de minste orders; Nederlandse voornamen)

## Overview page

1. > maak overzicht pagina voor tony `An overview for Tony with counts per status, stuck orders and the occupancy of ovens and couriers.` stel vragen als dingen onduidelijk zijn
2. > graag de seed van de orders iets kleiner maken, 15 orders in verschillende states

## Block in-oven status on detail page

1. > op dit moment kun je status naar over wijzigen zonder een een oven te selecteren. wat is een elegant manier dit op te lossen, geef advies bouw niets
2. > ik wil dat je op de status pagina niet in oven kan selecteren

## Mobile sidebar and deeplinkable order filter

1. > ik wil een aantal verbetering doorvoeren, aller eerst wil ik dat in mobiele toestand de sidebar geopend kan worden
2. > ik wil dat dit op geslagen word in de searchparams zodat we kunnen deeplinken (status filter on the orders page)

## Project sanitization

1. > waarom is overal effect promise gebruik en niet effect.fn
2. > maar effect heeft toch een drizzle adater
3. > https://github.com/drizzle-team/drizzle-orm/issues/5414
4. > update aub
5. > ik wil iets meer structuur aanbrengen in [server](apps/server) hoe zou je dit doen, maak files obv domein en export functions die aangeroepen worden in de handlers. geef advies over mogeijke andere patronen, houd het simpel
6. > kijk ook naar [shared](packages/shared) om het te structureren, doe een voorstel
7. > ja zet beide om
8. > maak pr aan als project sanitization
9. > breng ook wat structuur aan in [web](apps/web) ik wil lean routes, extract lists, forms per domein in web/app/features extract globale page componenten naar components/page.ts laat een voorstel zien bouw nog niets
10. > zo bouwen en pizza client hernoemen naar rpc client
11. > ja voeg toe aan de pr

## Deploy with Alchemy on Cloudflare

1. > ik wil pizza panic deployen met alchemy op cloudflare daarvoor moeten aantal dingen gebeuren lokaal wil ik dat dev ook werkt met alchemy, hiervoor moeten we dockercompose verwijderen en lokele docker postgres in alchemy gebruiken, online database is neon server moet omgezet worden naar een cloudflare worker web word een vite site. cors kan een probleem zijn, los dit ook op zet alles in 1 alchemy.run.ts en houd het zo simpel mogelijk stel vragen als dingen onduidelijk zijn (publieke server met CORS \*; live updates via één Durable Object; Alchemy maakt Neon aan; state lokaal)
