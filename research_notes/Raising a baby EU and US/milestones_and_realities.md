# Child Development Milestones and Day-to-Day Realities of Baby Life, 0–3 Years (for a realistic baby simulation app)

Research date: 2026-12-24. Sources are mostly US (CDC, NIH, AAP-attributed) and international (WHO, peer-reviewed meta-analyses), plus German data where found (SOEP sleep study). The research budget did not cover German KiGGS (RKI) figures; see Gaps.

## 1. Developmental milestones: motor, social-emotional, language, cognitive (what happens when)

### Takeaway
Milestones come as wide, overlapping windows, not fixed dates. In the WHO study, healthy children started walking alone anywhere from about 8 to 18 months (1st to 99th percentile). Since 2022 the CDC checklists list what at least 75% of children do by a given age. For the app, each simulated baby should draw its milestone ages from these distributions so that each baby is different.

### Cited Findings
**WHO Motor Development Study (Martorell et al., Acta Paediatrica 2006; n=816 children, 5 countries).** Windows of achievement, 1st to 99th percentile, in months — [PubMed](https://pubmed.ncbi.nlm.nih.gov/16817682/); [WHO tables](https://www.who.int/tools/child-growth-standards/standards/motor-development-milestones)
- Sitting without support: about 3.8 to 9.2 months (the narrowest window)
- Standing with assistance: about 4.8 to 11.4 months
- Hands-and-knees crawling: about 5.2 to 13.5 months. Some healthy children never crawl; WHO recorded crawling as a milestone some children skip (stated in the WHO MGRS methodology; not re-verified this session)
- Walking with assistance: about 5.9 to 13.7 months
- Standing alone: about 6.9 to 16.9 months
- Walking alone: about 8.2 to 17.6 months (with standing alone, the widest window)
- The authors say the windows "reflect normal variation" among healthy children. A later study in rural India found children reaching milestones somewhat later than the WHO windows — [WHO MDS summary/search results](https://pubmed.ncbi.nlm.nih.gov/16817682/)

**CDC "Learn the Signs. Act Early." checklists (2022 revision; Zubler et al., Pediatrics 2022;149(3):e2021052138).** The 2022 revision moved the threshold from the median to milestones that "MOST children (at least 75%)" reach by that age. It added 15- and 30-month checklists. Use corrected age for babies born more than 3 weeks early. A missed milestone is a reason to screen, not a diagnosis. Universal screening is recommended at 9, 18 and 30 months, and autism screening at 18 and 24 months — [PMC Zubler 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9680195); [AAFP editorial](https://www.aafp.org/afp/2022/1000/editorial-cdc-developmental-milestone-checklist); [CDC Milestones](https://www.cdc.gov/ncbddd/actearly/milestones/)

The checklist items below come from the CDC full checklist PDF — [CDC LTSAE checklists PDF](https://www.cdc.gov/wic-guide/media/pdfs/FULL-LIST-CDC_LTSAE-Checklists2021_Eng_FNL2_508.pdf):
- **2 months:** calms when spoken to or picked up; looks at your face; seems happy to see you; **smiles when you talk to or smile at her (social smile)**; makes sounds other than crying; reacts to loud sounds; watches you move; looks at a toy for several seconds; holds head up on tummy; opens hands briefly.
- **4 months:** smiles on own to get attention; chuckles (not yet a full laugh); coos ("oooo", "aahh"); makes sounds back; turns head to your voice; opens mouth at sight of breast or bottle when hungry; looks at hands; holds head steady unsupported; holds a toy placed in hand; swings at toys; brings hands to mouth; pushes up on elbows on tummy.
- **6 months:** knows familiar people; likes the mirror; **laughs**; takes turns making sounds; blows raspberries; squeals; puts things in mouth; reaches for a toy; closes lips to refuse food; **rolls tummy to back**; pushes up on straight arms; leans on hands when sitting.
- **9 months:** **shy, clingy or fearful around strangers**; several facial expressions; looks when name called; **reacts when you leave**; smiles or laughs at peek-a-boo; babbles "mamamama"/"babababa"; lifts arms to be picked up; **looks for objects dropped out of sight (early object permanence)**; bangs two things together; gets to sitting alone; **sits without support**; moves things hand to hand; rakes food.
- **12 months:** plays pat-a-cake; **waves bye-bye**; **calls a parent "mama"/"dada" or another special name**; understands "no"; puts a block in a cup; **looks for things he sees you hide**; **pulls to stand; cruises along furniture**; drinks from an open cup you hold; pincer grasp.
- **15 months:** copies other children; shows you objects; claps; hugs a stuffed toy; shows affection; **tries 1–2 words besides mama/dada**; looks at named objects; follows directions given with a gesture; points to ask; uses objects correctly (phone, cup); stacks 2 blocks; **takes a few steps alone**; finger-feeds.
- **18 months:** moves away but checks you are near; points to show interest; **tries 3+ words besides mama/dada**; follows one-step directions without gestures; copies chores; simple toy play (pushing a car); **walks alone**; scribbles; tries a spoon; climbs on and off a couch.
- **24 months:** notices when others are hurt; checks your face in new situations; **2-word phrases ("More milk")**; points to 2 body parts; plays with more than one toy at once; kicks a ball; **runs**; walks up a few stairs; eats with a spoon.
- **30 months:** plays next to and sometimes with other children; "Look at me!"; follows simple routines; **says about 50 words**; 2+ word phrases with an action word; says "I", "me", "we"; **uses things to pretend (feeds a block to a doll)**; follows 2-step instructions; knows at least one color; twists doorknobs; jumps with both feet; takes some clothes off.
- **36 months:** **calms within 10 minutes after you leave (e.g., daycare drop-off)**; joins other children to play; conversation with 2+ back-and-forth exchanges; asks who/what/where/why; says first name; **mostly understandable to others**; draws a circle; avoids hot objects; strings beads; puts on loose clothes; uses a fork.
- **48 months (beyond scope, for context):** pretends to be something else (teacher, superhero); 4+ word sentences.
- The CDC also notes that "most children are not able to toilet train until 2 to 3 years old" and that starting too early can cause stress — [CDC checklists PDF](https://www.cdc.gov/wic-guide/media/pdfs/FULL-LIST-CDC_LTSAE-Checklists2021_Eng_FNL2_508.pdf)

**Separation and stranger anxiety**
- Separation anxiety typically starts at about 8 months, is most intense between 10 and 18 months, and generally resolves by 24 months — [MSD Manual Professional](https://www.msdmanuals.com/professional/pediatrics/symptoms-in-infants-and-children/separation-anxiety-and-stranger-anxiety)
- Stranger anxiety normally starts at about 8–9 months and usually fades by age 2 — [Merck Manual](https://www.merckmanuals.com/professional/pediatrics/symptoms-in-infants-and-children/separation-anxiety-and-stranger-anxiety). Wikipedia gives an earlier peak, 6–12 months — [Wikipedia](https://Www.Wikipedia.org/wiki/Stranger_anxiety)
- Merck advises parents not to avoid separations because of separation anxiety, since avoiding them can hold back development — [Merck Manual](https://www.merckmanuals.com/professional/pediatrics/symptoms-in-infants-and-children/separation-anxiety-and-stranger-anxiety)

**Tantrums**
- Potegal et al. (parent narratives, n=335, ages 18–60 months): the most common tantrum length was 0.5–1 minute, and 75% of tantrums lasted 5 minutes or less — [UMN Experts](https://experts.umn.edu/en/publications/temper-tantrums-in-young-children-2-tantrum-duration-and-temporal/)
- Tantrums occur in 87% of 18–24-month-olds, 91% of 30–36-month-olds and 59% of 42–48-month-olds. At least one tantrum a day: 20% of 2-year-olds, 18% of 3-year-olds, 10% of 4-year-olds — [NCBI/StatPearls & PMC review](https://www.ncbi.nlm.nih.gov/books/NBK544286/); [PMC3293480](https://pmc.ncbi.nlm.nih.gov/articles/PMC3293480)
- Across ages 18–60 months, tantrums average about once a day with a median length of about 3 minutes — [StatPearls](https://www.ncbi.nlm.nih.gov/books/NBK544286/)
- A 2022 study (n=861, ages 1–5) found tantrum frequency falls with age while duration rises — [PMC9462137](https://pmc.ncbi.nlm.nih.gov/articles/PMC9462137/)

### Inferences
- Simulation design: sample each baby's milestone age from a distribution, for example WHO walking alone with a median near 12 months and a tail out to about 17.6 months. Use the CDC checklist ages as "check-in" moments. If a milestone is missed at a check-in, prompt a "talk to your pediatrician" event rather than show an alarm.
- The rough language curve from the CDC items: social smile about 2 months, cooing about 4 months, laughing about 6 months, babbling about 9 months, first word ("mama/dada" as a name) about 12 months, 1–2 more words at 15 months, 3+ at 18 months, 2-word phrases at 24 months, about 50 words at 30 months, conversation and questions at 36 months. These are 75th-percentile ages, so many babies get there earlier.
- A suggested emotional arc: stranger and separation anxiety from about 8–9 months to 24 months, with a peak at 10–18 months; tantrum phase from 18 to 48 months, peaking around 2–3 years (prevalence 87–91%). Most tantrums last under 5 minutes.

### Gaps
- I did not verify the ages when pretend play starts outside the CDC items (30 months: pretend with objects; 4 years: role play). Developmental-psychology sources often put first pretend acts at around 12–18 months.
- I found no reliable figure for the share of 18–24-month-olds who tantrum daily.
- Rolling (front to back and back to front) is not one of the WHO six milestones. CDC lists tummy-to-back at 6 months (75th percentile).

## 2. Growth: weight, length, teeth

### Takeaway
Teeth timing from the ADA chart is solid: the first teeth (lower central incisors) come in at about 6–10 months, and the full set of 20 primary teeth is usually in by about 33 months. Rules of thumb for weight doubling and tripling were not checked against WHO tables this session.

### Cited Findings
- ADA primary tooth chart: lower central incisors 6–10 months, shed at 6–7 years. Timing varies by child — [ADA MouthHealthy chart](https://www.Mouthhealthy.org/-/media/project/ada-organization/ada/mouthhealthy/files/activity-sheets/adaprimarytoothdev_eng.pdf)
- The MSD Manual (based on a 2024 meta-analysis) gives 5–10 months for lower central incisors — [MSD Manuals tooth eruption table](https://www.msdmanuals.com/professional/multimedia/table/tooth-eruption-times)
- A manufacturer chart says the first tooth often appears at 4–6 months (non-clinical source) — [Oral-B](https://oralb.com/en-us/oral-healthbaby-teeth-eruption-chart/)
- WHO Child Growth Standards (the weight-for-age and length-for-age tables WHO recommends for ages 0–5; Germany and the US CDC both recommend WHO charts for ages 0–2) — [WHO Child Growth Standards](https://www.who.int/tools/child-growth-standards/standards/motor-development-milestones)

### Inferences
- The usual paediatric rules of thumb are: birth weight doubles by about 4–6 months and triples by about 12 months; length grows about 50% (about 25 cm) in year one; most babies have about 6–8 teeth at age 1 and all 20 by about 2.5–3 years. These are common teaching rules and were **not verified with a source this session**. Check them against the WHO weight-for-age tables before using them in the app.
- For teething, the app could offer drool, chewing and fussiness events around each eruption window. The AAP and NHS say teething does not cause high fever or diarrhoea, but those sources were not fetched here (see Gaps).

### Gaps
- I did not get the WHO weight-for-age median values (for example, boys about 3.3 kg at birth, about 9.6 kg at 12 months). Pull them directly from the WHO tables.
- I did not source the list of teething symptoms (drooling, gum rubbing, irritability, mild temperature rise but not true fever). Recommended sources: NHS "Baby teething symptoms" and AAP HealthyChildren.

## 3. Crying realities

### Takeaway
Newborns fuss or cry about 2 hours a day on average for the first 6 weeks (117–133 min/day), falling to about 68 min/day by 10–12 weeks (Wolke 2017 meta-analysis of 8,690 infants). Colic is rare after about 9 weeks. The "PURPLE" crying period starts around 2 weeks, peaks around 2 months and eases by about 3–5 months.

### Cited Findings
- Wolke, Bilgin & Samara (J Pediatrics 2017): 28 diary studies (33 samples), 8,690 infants. Mean fuss/cry was stable at 117–133 min/day (SD 66–70) in the first 6 weeks and fell to 68 min/day (SD 46.2) by 10–12 weeks. They found **no statistical evidence for a universal crying peak at 6 weeks** across studies. Colic (modified Wessel criteria: crying more than 3 h/day on more than 3 days/week) is rare after 9 weeks. The authors suggest defining excessive crying as above the 90th percentile of their chart — [PubMed](https://pubmed.ncbi.nlm.nih.gov/28385295/); [WRAP Warwick](https://wrap.warwick.ac.uk/87542/)
- Period of PURPLE Crying (term coined by Dr. Ronald Barr): crying starts around 2 weeks and peaks around the 2nd month. Sources give the end as 3–4 months, 3–5 months, or 3–6 months. "Period" is in the name to remind caregivers that the phase ends — [Cook Children's](https://www.cookchildrens.org/health-resources/newborn/care/period-of-purple-crying/); [UNC Health Talk](https://healthtalk.unchealthcare.org/your-babys-purple-crying-is-difficult-but-normal/); [UW PURPLE handout](https://healthonline.washington.edu/sites/default/files/record_pdfs/Baby-Care-14-Period-PURPLE-Crying.pdf)

### Inferences
- Simulation curve: about 2 h/day of fuss/cry in weeks 0–6, spread over many episodes, often clustered in the late afternoon and evening. Taper to about 1 h/day by week 12. About 1 in 10 simulated babies could be "colicky", with more than 3 h/day for several weeks, ending at about 3–4 months.
- Wolke's dataset also showed differences between countries (the UK, Canada and Italy higher; Denmark, Germany and Japan lower), but I could not confirm the numbers because the full text was unavailable (HTTP 503).

### Gaps
- Colic prevalence by week (Wolke 2017 reported roughly 17–25% in weeks 1–6, falling to about 0.6% at 10–12 weeks) could **not be verified** because the full text was unreachable. Check before use.
- I did not research night-waking frequency by age.

## 4. Illness realities

### Takeaway
Frequent illness is normal. Young children typically get about 6–8 colds a year at home and 8–12+ in daycare. A 2026 UCL review puts a nursery starter at about 12–15 respiratory infections in the first year. 5 in 6 children have an ear infection by age 3, and nearly all have had RSV by age 2.

### Cited Findings
- Colds per year: on average 7–8, and up to 12 is still normal for babies, toddlers and preschoolers (Mayo Clinic) — [Mayo Clinic via search](https://dev-mcpress.mayoclinic.org/?p=60281); [University of Utah Health](https://healthcare.utah.edu/the-scope/shows/0_5nzgsffm)
- 8–10 respiratory infections a year in the first two years (attributed to the AAP) — [UPMC](https://www.upmc.com/healthbeat/pediatrics/daycare-syndrome)
- 10–12 respiratory infections a year is normal in daycare (attributed to the AAP) — [Ohio State](https://health.osu.edu/health/virus-and-infection/daycare-illness)
- A 2026 UCL review: a typical 1-year-old starting nursery will have about 12–15 respiratory infections in the first year, and this helps build the immune system — [UCL News, Mar 2026](https://www.ucl.ac.uk/news/2026/mar/frequent-infections-nursery-help-toddlers-build-immune-systems)
- Children at home get about 6–8 respiratory infections a year. By age 3 they get about half as many colds — [WHYY](https://whyy.org/segments/is-qdaycare-syndromeq-a-truth-or-myth/)
- Children in large childcare settings are twice as likely to have frequent colds (more than 6 a year). Over the longer term, early daycare kids are not sicker overall; they get colds earlier (Tucson cohort, birth to 13 years) — [ParentData](https://parentdata.org/how-often-kids-sick/); [Univ. of Arizona](https://experts.arizona.edu/en/publications/influence-of-attendance-at-day-care-on-the-common-cold-from-birth/)
- Ear infections: "Five out of six children will have at least one ear infection by their third birthday" — [NIDCD](https://www.nidcd.nih.gov/health/ear-infections-children)
- RSV: nearly every child gets RSV by age 2. A CDC slide deck says 68% are infected in the first year and 97% by age 2. Before RSV immunisation, an estimated 58,000–80,000 US children under 5 were hospitalised each year. In 2024–25, after maternal vaccine and nirsevimab rollout, hospitalisations of infants under 3 months fell about 50% — [CDC RSV](https://www.cdc.gov/rsv/infants-young-children/index.html); [FDA-hosted CDC deck](https://www.fda.gov/media/168259/download); [URMC](https://www.urmc.rochester.edu/community-health/news-events/big-win-in-infant-health-rsv-hospitalizations-cut-in-half-following-new-preventive-measures)

### Inferences
- Simulation rate: about 6–8 minor illness episodes a year at home, about 10–15 in the first daycare year (in Germany, Kita entry is commonly at 1–3 years), roughly halving by age 3. Each cold lasts about 7–10 days. At least one ear-infection storyline before age 3 is realistic for about 83% of babies.
- In 2026, RSV storylines should take immunisation status into account (nirsevimab is offered in both Germany and the US).

### Gaps
- **Fever frequency** per year: I found no reliable figure.
- **Hand-foot-and-mouth disease:** incidence not researched; it is a common daycare illness, mostly under age 5.
- **German data (RKI KiGGS):** not retrieved this session.
- Gastroenteritis episodes per year: not researched.

## 5. Daily logistics and injuries

### Takeaway
Expect about 8–12 nappy changes a day for newborns, falling to about 6–8 at 12 months: roughly 2,500–3,000 nappies in year one. Parents lose the most sleep in the first 3 months. German SOEP data show sleep does not fully recover for up to 6 years. Falls are the leading cause of non-fatal infant injury.

### Cited Findings
- Nappies: about 8–12 a day for newborns ([Pampers](https://www.pampers.com/en-us/baby/diapering/article/how-many-diapers-a-day); [Healthline](https://www.healthline.com/health/baby/how-many-newborn-diapers-do-i-need)); about 6–8 a day by 12 months ([Science Insights](https://scienceinsights.org/how-many-diapers-per-day-by-age-chart-included/)); about 2,500–3,000 in the first year ([Babylist](https://www.babylist.com/hello-baby/how-many-diapers-babys-first-year)). The low outlier is 1,620–2,340 ([Withjoy](https://withjoy.com/baby-guides/how-many-newborn-diapers-do-i-need/)). Cost about $0.20–0.30 per nappy, roughly $500–900 a year. Note: these are mostly manufacturer or retail sources.
- Parent sleep (Richter et al., Sleep 2019; German SOEP, 2,541 mothers and 2,118 fathers, 2008–2015): sleep satisfaction and duration did not fully recover for up to 6 years after the first child. The low point was the first 3 months postpartum, and women were more affected. Income, age and single vs. dual parenting made little difference — [PubMed 30649536](https://pubmed.ncbi.nlm.nih.gov/30649536/); [DIW Berlin](https://www.diw.de/de/diw_01.c.614814.de/themen_nachrichten/)
- Press coverage of the same study: mothers lost about 40 min of sleep per night over the first year and sleep satisfaction fell 1.7 points (0–10 scale) after a first child; fathers lost less. These figures are from press, not the paper itself — [Irish Times](https://www.irishtimes.com/life-and-style/health-family/parenting/new-parents-face-up-to-six-years-of-sleep-deprivation-study-says-1.3808119)
- Injuries: falls are the most frequent cause of infant injury in a US national ED study, with about 8,789 non-fatal falls for every fatal one — [PubMed 12359797](https://www.pubmed.ncbi.nlm.nih.gov/12359797/)
- Among ED visits for fall-related traumatic brain injury in children 0–4, 59.7% were age 1 or younger — [CDC Stacks](https://stacks.cdc.gov/view/cdc/159522/cdc_159522_DS1.pdf)
- Babies left on changing tables, beds or sofas can roll off — [Rhode Island Dept. of Health](https://health.ri.gov/injury-prevention/childhood-falls?language=vi)
- A South Korean registry found nappy-changing falls were 0.6% of pediatric fall injuries (298 of 51,474), and 81.2% involved infants under 1 — [PMC12866351](https://pmc.ncbi.nlm.nih.gov/articles/PMC12866351)

### Inferences
- A risk timeline: once rolling starts (about 4–6 months), "baby rolled off the bed or changing table" becomes a real hazard. With cruising and walking (about 9–15 months), falls on furniture and stairs dominate. From about 30–36 months, the CDC milestone of avoiding hot objects suggests burns become a teaching moment.
- Feeding frequency (newborns about 8–12 feeds per 24 h) is commonly cited by AAP and NHS but was not sourced here; it is probably covered by another researcher.

### Gaps
- Laundry loads per week: no reliable source found.
- Feeds per day by age: not researched in this scope.
- German accident statistics (BZgA or Destatis): not retrieved.

## 6. Emotional realities for parents

### Takeaway
Up to 8 in 10 mothers get the "baby blues", which usually clear within 2 weeks. About 1 in 10 to 1 in 7 mothers develop postnatal depression in the first year, and about 8–10% of fathers do too. Couples' relationship satisfaction often drops after birth, though non-parents show similar declines over the same period.

### Cited Findings
- Baby blues: "as many as eight out of 10 women" (attributed to the NHS by a news article; I did not find this wording on an NHS page). It usually resolves within 2 weeks of birth. Symptoms lasting longer may signal postnatal depression — [NHS: feeling depressed after birth](https://www.nhs.uk/conditions/pregnancy-and-baby/feeling-depressed-after-birth); [Yahoo/NHS report](https://uk.style.yahoo.com/postnatal-depression-signs-symptoms-treatment-mental-health-support-new-mothers-125713676.html)
- Postnatal depression affects "around 1 in 10 women" and can start any time in the first year — [NHS PND overview](https://www.nhs.uk/mental-health/conditions/post-natal-depression/overview/). A meta-analysis of healthy mothers found postpartum depression prevalence of 17% and incidence of 12% — [PubMed 30114665](https://pubmed.ncbi.nlm.nih.gov/30114665/). In high-income countries, maternal depression is about 13% postnatally — [PMC9233234 (Smythe et al. JAMA Netw Open 2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9233234)
- Postnatal anxiety (Dennis et al., Br J Psychiatry 2017): clinically diagnosed anxiety disorder 9.9% postnatally (15.2% antenatally), as reported in secondary citations — [Cambridge BJPsych](https://www.cambridge.org/core/journals/the-british-journal-of-psychiatry/article/prevalence-of-antenatal-and-postnatal-anxiety-systematic-review-and-metaanalysis/9CF2AC0D36E9FF13A32022460FCBA7EE)
- Fathers: 8.4% (95% CI 7.2–9.6%) in a 2016 meta-analysis — [PubMed 27475890](https://pubmed.ncbi.nlm.nih.gov/27475890/); 10.4% in Paulson & Bazemore (JAMA 2010), highest at 3–6 months postpartum and moderately correlated with maternal depression — [PubMed 20483973](https://pubmed.ncbi.nlm.nih.gov/20483973/); 8.75% across the first postpartum year (2020 meta-analysis) — [PubMed 31757623](https://pubmed.ncbi.nlm.nih.gov/31757623/)
- Relationship satisfaction: Doss et al. (JPSP 2009, 8-year prospective study) found steep declines right after birth that continued over the following years. Their literature review notes earlier studies reporting large drops in 20–59% of couples (others claimed 70%). A meta-analysis (Mitnick et al.) found non-parents show a similar decline over comparable time, so not all of the drop is due to the baby — [Doss 2009 PDF](https://local.psy.miami.edu/faculty/dmessinger/c_c/rsrcs/rdgs/emot/doss.jpsp.2009.parenthood.pdf); [PMC2702669](https://pmc.ncbi.nlm.nih.gov/articles/PMC2702669)

### Inferences
- The app could include parent-wellbeing check-ins, for example an EPDS-style mood prompt at about 2 weeks and about 2–6 months, and "partner time" mechanics. The data support showing both partners as at risk, with fathers peaking at 3–6 months.
- The popular claim that "90% of couples see satisfaction drop" was **not supported** by the sources found. Use the 20–59% range or describe the drop qualitatively.

### Gaps
- The 50–80% range for baby blues in the peer-reviewed literature was not directly verified; the commonly cited range is 50–80% (or 40–80%) in obstetric texts.
- German-specific PND prevalence was not found.
- The "17% maternal anxiety" figure that sometimes circulates could not be sourced.
