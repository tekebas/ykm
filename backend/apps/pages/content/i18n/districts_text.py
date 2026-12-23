"""İlçe rehberlerinin ilçeye özgü metinlerinin çevirisi (focus, summary, notlar, ek SSS).

Türkçe asılları guides.py ve districts_wave2.py içindedir; sıra ve sayı aynı olmalıdır (3 not, 1 ek SSS).
Çeviriler bilgilendirme amaçlıdır; hukuken bağlayıcı olan Türkçe metindir.
"""

# fmt: off
EN = {
    "bakirkoy": {
        "focus": "coastline, protected areas and zoning status",
        "summary": "In Bakırköy, as in Istanbul's other districts, urban transformation starts with a risky building assessment under Law No. 6306 and proceeds with a decision taken by the owners by a simple majority of their shares. Because the coastline, protected areas and zoning plan conditions in the district can directly affect the height and density of the new building, it is important to clarify the zoning status first.",
        "notes": [
            "On parcels close to the sea, the shoreline boundary and coastal legislation may limit building conditions.",
            "Some areas such as Yeşilköy may contain listed buildings or conservation sites; in these areas the regional conservation board process applies.",
            "Where the existing building's legal floor area exceeds the rights under the new zoning plan, flat-for-land sharing may become harder; for this reason the zoning status document is the first input of the preliminary assessment.",
        ],
        "extra_faq": [
            ("Where can I find out my zoning status in Bakırköy?", "<p>The zoning status and plan notes are obtained from Bakırköy Municipality's zoning departments or the municipality's online zoning query services. For parcels in protected areas, the decisions of the relevant regional conservation board should also be examined.</p>"),
        ],
    },
    "bahcelievler": {
        "focus": "adjoining buildings, narrow parcels and parking solutions",
        "summary": "In Bahçelievler, urban transformation starts with a risky building assessment under Law No. 6306; the owners decide by a simple majority of their shares, followed by the contract, demolition, permit and construction. On densely built streets with adjoining buildings and narrow parcels, parking, shelters and building setbacks are the main issues that determine how efficient the new project can be.",
        "notes": [
            "On narrow parcels with adjoining buildings, the parking requirement may not be met within the project; the parking fee or merging with neighbouring parcels should be considered.",
            "Transformation together with neighbouring buildings through block or parcel merging can provide a shared basement and more efficient floor plans; however, each building needs its own owners' decision.",
            "With adjoining buildings, shoring and ground measures to protect neighbouring structures during demolition and excavation should be planned at the design stage.",
        ],
        "extra_faq": [
            ("Can we carry out transformation together with the neighbouring building in Bahçelievler?", "<p>Yes, it is possible if merging the parcels complies with the zoning plan. The owners of each building take their own decision by a simple majority; the merger, zoning implementation and title deed procedures are carried out separately.</p>"),
        ],
    },
    "kadikoy": {
        "focus": "risky areas, conservation zones and land value",
        "summary": "In Kadıköy, urban transformation proceeds under Law No. 6306 either building by building through a risky building assessment or area by area in declared risky areas; in both cases the owners decide by a simple majority of their shares. The fact that some parts of the district were declared risky areas in the past, together with the protected areas, are the first issues that determine which route the process will take.",
        "notes": [
            "Some areas such as Fikirtepe were included in risky areas in the past. Confirm with the Provincial Directorate and the municipality whether your parcel is within a risky area; the implementation rules in a risky area differ from building-based transformation.",
            "Areas such as Moda and its surroundings may contain listed buildings and conservation site boundaries; in that case the approval of the regional conservation board is required.",
            "Where land values are high, the flat-for-land sharing ratio should be assessed together with the zoning rights and location.",
        ],
        "extra_faq": [
            ("Does the process change if my building in Kadıköy is in a risky area?", "<p>Yes. In declared risky areas implementation is planned area by area and the authority's role is more prominent; steps different from the building-based risky building process may apply. The parcel's status should first be officially confirmed.</p>"),
        ],
    },
    "kartal": {
        "focus": "ground and slope conditions that vary between the coast and the hillsides",
        "summary": "In Kartal, urban transformation starts with a risky building assessment under Law No. 6306 and proceeds with a decision taken by the owners by a simple majority of their shares. As ground and topographic conditions can vary markedly between the coastal and hillside areas, the ground survey and the zoning plan are the inputs that most affect the project's cost and duration.",
        "notes": [
            "On sloping parcels, retaining structures and excavation costs can significantly affect the new project's budget.",
            "In the coastal area, coastal legislation applies, and on parcels near reclaimed land the need for ground improvement should be assessed with survey reports.",
            "In areas close to main transport axes, zoning plan amendments may have changed building conditions; the current plan notes should be obtained from the municipality.",
        ],
        "extra_faq": [
            ("Why is the ground survey important in Kartal?", "<p>The ground survey determines the new building's foundation system and, if necessary, the ground improvement method. On sloping or reclaimed ground these items can affect the total cost, so they need to be known before the contract.</p>"),
        ],
    },
    "kucukcekmece": {
        "focus": "lake and stream-bed ground, multi-block complexes",
        "summary": "In Küçükçekmece, urban transformation starts with a risky building assessment under Law No. 6306; the owners decide by a simple majority of their shares and the project is carried out after a permit is obtained from the municipality. In this district, which covers a large area, ground conditions differ between areas near the lake and stream beds and areas with firm ground, so a parcel-specific survey is decisive.",
        "notes": [
            "On parcels around Lake Küçükçekmece and near stream beds, the results of the ground survey may determine the foundation system and the cost.",
            "As there are zoning plans from different periods across the district, the difference between the existing floor area and the rights under the new plan should be examined parcel by parcel.",
            "In multi-block complexes, whether the blocks are transformed together or separately should be planned from the start in terms of common areas and parking.",
        ],
        "extra_faq": [
            ("Can the blocks in our complex in Küçükçekmece be transformed separately?", "<p>The risky building assessment can be carried out block by block; however, for blocks on a shared parcel, zoning, common areas and parking solutions affect the whole complex. It is therefore recommended that the owners agree on a roadmap for the entire complex.</p>"),
        ],
    },
    "uskudar": {
        "focus": "the Bosphorus Law and historic area restrictions",
        "summary": "In Üsküdar, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In areas close to the Bosphorus, building restrictions under the Bosphorus Law, and in historic areas the conservation board processes, may determine the size and schedule of the new building.",
        "notes": [
            "In the Bosphorus shoreline, foreground and background zones, Bosphorus Law No. 2960 and the related zoning plans restrict building; more than the existing rights is often not possible.",
            "Neighbourhoods with a historic fabric may contain listed buildings and conservation sites; the regional conservation board approval process may lengthen the schedule.",
            "Where building rights are limited, turnkey or strengthening options may be more realistic than flat-for-land.",
        ],
        "extra_faq": [
            ("Is transformation possible for my building in the Bosphorus area of Üsküdar?", "<p>It is possible; however, the Bosphorus Law and the related plans limit the height and area of the new building. For this reason, rather than expecting additional floors or apartments, the aim should be a safe building within the existing rights, and the financing model should be chosen accordingly.</p>"),
        ],
    },
    "maltepe": {
        "focus": "sloping parcels, the coastal strip and zoning differences",
        "summary": "In Maltepe, urban transformation starts with a risky building assessment under Law No. 6306 and continues with a decision taken by the owners by a simple majority of their shares. As ground and zoning conditions differ between the coastal strip and the sloping areas to the north, the parcel's location and plan notes are examined first in the preliminary assessment.",
        "notes": [
            "On sloping and hillside parcels, retaining walls and excavation costs affect the budget; a ground survey should be commissioned at an early stage.",
            "In areas close to the sea, coastal legislation and groundwater conditions may affect basement and parking solutions.",
            "There may be different zoning plan decisions on the same street; what was done on neighbouring buildings should not be taken as a precedent for your parcel.",
        ],
        "extra_faq": [
            ("The neighbouring building in Maltepe was built with more floors; can we do the same?", "<p>Each parcel's zoning rights are determined by its own plan notes. The number of floors on the neighbouring building may belong to a different plan decision, parcel size or period; definitive information is obtained with the zoning status document.</p>"),
        ],
    },
    "avcilar": {
        "focus": "the experience of the 1999 earthquake and variable ground conditions",
        "summary": "In Avcılar, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In Avcılar, one of the districts where damage in Istanbul was concentrated in the 1999 Marmara earthquake, ground conditions change from neighbourhood to neighbourhood, so a parcel-specific ground survey is decisive in the design of the new building.",
        "notes": [
            "Ground conditions can change over short distances; the survey result of a neighbouring parcel should not be considered sufficient for your parcel.",
            "If ground improvement or a special foundation system is needed, this cost may affect the flat-for-land sharing ratio; it should be clarified before the contract.",
            "In areas near the coast and the lake, coastal legislation and plan notes should also be checked.",
        ],
        "extra_faq": [
            ("My building in Avcılar was built after 1999; can it still be risky?", "<p>It can. The year of construction alone is not decisive; concrete quality, reinforcement details, the ground and later alterations affect the building's performance. A definitive result is obtained only through a risky building assessment by a licensed firm.</p>"),
        ],
    },
    "adalar": {
        "focus": "conservation site status, listed wooden mansions and sea-borne logistics",
        "summary": "In Adalar, urban transformation legally proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares; however, the main framework determining implementation is conservation legislation. Because of the islands' conservation site status and the many listed wooden buildings, strengthening or restoration is often considered here instead of demolition and reconstruction.",
        "notes": [
            "Most of the islands are within a conservation site; building conditions depend on the conservation zoning plan and the decisions of the regional conservation board, and expectations of additional floors or area are usually not realistic.",
            "Even if a listed building is found to be risky, it may not be possible to demolish it and rebuild freely; survey, restitution and restoration projects are carried out with board approval.",
            "As materials and machinery are transported by sea and with limited vehicle permits, site logistics should be planned as a separate item in the budget and schedule.",
        ],
        "extra_faq": [
            ("Can urban transformation be carried out for our listed wooden mansion in Adalar?", "<p>For listed buildings, the process follows the legislation on the protection of cultural property. Whether the building is risky can be assessed; however, the type of intervention (strengthening, restoration or faithful reconstruction) depends on the approval of the regional conservation board. The building's listing status and conservation group should be determined first.</p>"),
        ],
    },
    "arnavutkoy": {
        "focus": "buildings with a building registration certificate, watershed and airport surroundings",
        "summary": "In Arnavutköy, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In a district with large rural areas, village settlements and fast-growing residential areas, whether the building is within the zoning plan and its legal status are the first questions that determine under which conditions transformation can take place.",
        "notes": [
            "For buildings registered with a building registration certificate, the certificate does not automatically give the new building zoning rights; the new design is permitted according to the zoning plan in force.",
            "In areas close to drinking water basins and forests, building may be limited by protection zones; which zone the parcel falls in should be confirmed from the plan notes.",
            "Around Istanbul Airport there may be height restrictions for flight safety; these constraints should also be taken into account when calculating the number of floors.",
        ],
        "extra_faq": [
            ("Can our building with a building registration certificate in Arnavutköy be included in transformation?", "<p>It can. The risky building assessment can be carried out regardless of the building's permit status. However, since the new building will be designed according to the zoning plan in force, it should not be assumed that the whole existing area will be provided in the new project; sharing should be discussed on that basis.</p>"),
        ],
    },
    "atasehir": {
        "focus": "cooperative buildings, older neighbourhoods and complex-type developments",
        "summary": "In Ataşehir, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. Because new high-rise buildings sit side by side with older fabric such as İçerenköy, Kayışdağı and Küçükbakkalköy, the need for and scope of transformation vary markedly from neighbourhood to neighbourhood.",
        "notes": [
            "Older buildings built by cooperatives may not have moved to condominium ownership or may have shared title deeds; the decision process should not start before the list of owners and land shares has been obtained up to date from the land registry.",
            "As parcels can be small in older neighbourhoods, how parking and shelter requirements will be met in the new project should be clarified early.",
            "On sloping parcels at the foot of Kayışdağı, excavation and retaining costs may affect the budget.",
        ],
        "extra_faq": [
            ("How is a decision taken in a building in Ataşehir with a shared title deed and no condominium easement?", "<p>With a shared title deed, too, the decision is taken by a simple majority of co-owners in proportion to their shares on the title deed. What matters is identifying all co-owners and their shares correctly from current land registry records; undivided inherited shares are also included in this calculation.</p>"),
        ],
    },
    "bagcilar": {
        "focus": "dense development, unpermitted floors and narrow parcels",
        "summary": "In Bağcılar, urban transformation starts with a risky building assessment under Law No. 6306; the owners decide by a simple majority of their shares and the new building is built after a permit is obtained from the municipality. In a district that saw fast and dense development, floors added without a permit and narrow, adjoining parcels are the most sensitive issues determining the sharing in the new project.",
        "notes": [
            "Floors added later without a permit do not automatically count as rights in the new project; the basis is the zoning plan. How these floors will be treated in the sharing should be clearly agreed among the owners.",
            "On narrow parcels with adjoining buildings, the parking requirement may not be met within the project; parcel merging and the parking fee should be compared.",
            "In buildings with shops and workshops on the ground floor, the moving schedule of commercial owners and tenants should be planned at the contract stage.",
        ],
        "extra_faq": [
            ("Some floors of our building in Bağcılar have no permit; can transformation still be carried out?", "<p>Yes. The risky building assessment is independent of the permit status. The new building, however, is permitted according to the zoning plan in force; it should therefore not be assumed that unpermitted floors will have an equivalent in the new project, and the sharing ratio should be discussed once the zoning rights are clear.</p>"),
        ],
    },
    "basaksehir": {
        "focus": "relatively new complexes, multi-block developments and watershed areas",
        "summary": "In Başakşehir, as in other districts, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. Although the building stock is newer than the Istanbul average, older fabric such as Altınşehir and Şahintepe and complexes built before the current earthquake regulation should be assessed separately.",
        "notes": [
            "In relatively new buildings, too, the regulation in force at the time of construction, the concrete quality and site supervision determine the building's earthquake performance; the year of construction alone is not an indicator of safety.",
            "In multi-block complexes, common areas, parking and the management plan concern the whole complex, so even if decisions are taken block by block, a roadmap for the entire complex is needed.",
            "On parcels near the drinking water basin and protected areas to the north, building conditions should be confirmed with the plan notes.",
        ],
        "extra_faq": [
            ("Is a risk assessment needed for our building in Başakşehir built after 2000?", "<p>It is not mandatory; however, if there are doubts about the concrete quality, reinforcement or later alterations, a risky building assessment or performance analysis provides accurate information. The result may also show that strengthening, rather than demolition and reconstruction, or no action at all, is needed.</p>"),
        ],
    },
    "bayrampasa": {
        "focus": "mixed residential-commercial buildings and former industrial parcels",
        "summary": "In Bayrampaşa, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In a district where housing, commerce and small industry developed side by side, mixed buildings with shops or workshops on the lower floors and the zoning function of former industrial parcels come to the fore in transformation planning.",
        "notes": [
            "In mixed buildings, the land shares of shop owners directly affect the decision majority; where and in what size the commercial units will be located in the new project should be discussed from the start.",
            "On parcels formerly used for industry or storage, the function in the zoning plan may not be residential; a residential project should not be assumed before the plan function is confirmed.",
            "On parcels close to main roads and rail lines, plan amendments and traffic restrictions may affect site planning.",
        ],
        "extra_faq": [
            ("How are the shops under our building in Bayrampaşa counted in the decision?", "<p>Shops are also independent units and their owners take part in the decision in proportion to their land shares on the title deed. As the basis is the land share, not the number of floors or people, commercial units with large land shares can be decisive in forming the majority.</p>"),
        ],
    },
    "besiktas": {
        "focus": "Bosphorus restrictions, high land values and older apartment buildings",
        "summary": "In Beşiktaş, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In neighbourhoods on the Bosphorus shore the Bosphorus Law, and in older apartment buildings in areas such as Levent and Etiler the fact that the existing building may be larger than the zoning plan allows, determine the project's scale and financing model.",
        "notes": [
            "In Bosphorus neighbourhoods such as Ortaköy, Bebek and Kuruçeşme, Bosphorus Law No. 2960 and the related plans restrict building; even keeping the existing area may not always be possible.",
            "Where land values are high and additional zoning rights are limited, the turnkey model (in which the owners bear the construction cost) may be more feasible than flat-for-land.",
            "For parcels within listed building and conservation site boundaries, the regional conservation board approval should be added to the schedule.",
        ],
        "extra_faq": [
            ("Why does turnkey come to the fore instead of flat-for-land in Beşiktaş?", "<p>In flat-for-land, the contractor's cost is covered by the units it keeps in the new project. If the zoning rights do not increase or even decrease, the area left for the contractor is limited. In this case the turnkey model, in which the owners pay the construction cost, may be the more realistic way to keep the existing sizes.</p>"),
        ],
    },
    "beykoz": {
        "focus": "forest and 2B land, the Bosphorus and village settlements",
        "summary": "In Beykoz, urban transformation starts with a risky building assessment under Law No. 6306 and proceeds with a decision taken by the owners by a simple majority of their shares. As most of the district consists of forest and protected areas and its shoreline lies within the Bosphorus area, the parcel's title deed type and the building regime it is subject to should be clarified first.",
        "notes": [
            "On land removed from forest status (2B) or in village settlement areas, the title deed type and zoning status are the first issues determining whether transformation is possible.",
            "In the shoreline and foreground zones, the Bosphorus Law limits building height and area; the aim should be a safe building rather than additional floors.",
            "In denser residential areas such as Kavacık and Çubuklu, sloping parcels may increase excavation and retaining costs.",
        ],
        "extra_faq": [
            ("Is transformation possible for our building on 2B land in Beykoz?", "<p>First the property's title deed record and current zoning status should be determined. On parcels with a title deed and a zoning plan the process works as for other buildings; in areas where ownership or the plan is unclear, no permit can be obtained, so the transformation plan should not be finalised before these issues are resolved.</p>"),
        ],
    },
    "beylikduzu": {
        "focus": "high-rise complexes, coastal slopes and buildings with many owners",
        "summary": "In Beylikdüzü, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a district largely built over the last thirty years, multi-block high-rise complexes predominate; on the slopes near the coast, ground and slope stability should be examined parcel by parcel.",
        "notes": [
            "High-rise buildings with many independent units have many owners; if notification, meetings and the decision process are not planned, the schedule gets longer.",
            "Coastal areas such as Gürpınar and Yakuplu may include sloping areas that can be prone to landslides; the ground survey and, if necessary, slope measures are reflected in the project cost.",
            "Even in relatively new buildings, the building inspection period and workmanship quality vary; a risk assessment or performance analysis before the decision provides accurate information.",
        ],
        "extra_faq": [
            ("How is a decision taken in a high-rise building with many owners in Beylikdüzü?", "<p>The decision is taken by a simple majority of shares according to land shares, not the number of people. The more owners there are, the more important accurate address and notification details become; the notifications and periods for owners who do not join the decision are set out in the legislation.</p>"),
        ],
    },
    "beyoglu": {
        "focus": "urban conservation sites, listed masonry buildings and narrow streets",
        "summary": "In Beyoğlu, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares; however, in historic areas such as Galata, Cihangir and Tarlabaşı, urban conservation site and listing decisions set the limits of implementation. For a large share of the district's masonry and older reinforced concrete buildings, the conservation board process determines the schedule.",
        "notes": [
            "In urban conservation sites, the facade, height and massing of the new building depend on the conservation zoning plan and the approval of the regional conservation board; the board's opinion may be needed for unlisted buildings as well.",
            "For masonry and historic buildings, strengthening or restoration instead of demolition should be assessed with a technical report together with the owners' expectations.",
            "On narrow and sloping streets, machinery access, material storage and the protection of neighbouring buildings require special site planning.",
        ],
        "extra_faq": [
            ("If our historic masonry building in Beyoğlu is found to be risky, must it be demolished?", "<p>It depends on whether the building is listed. For listed buildings, the regional conservation board decides the type of intervention; strengthening or restoration comes to the fore. For unlisted buildings, demolition and reconstruction are possible, but the new building must comply with the urban conservation site conditions.</p>"),
        ],
    },
    "buyukcekmece": {
        "focus": "the lake basin, coastal holiday complexes and shoreline ground",
        "summary": "In Büyükçekmece, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. The Lake Büyükçekmece water basin, the holiday complexes along the coast and the shoreline ground are the main factors determining under which conditions a building can be rebuilt in the district.",
        "notes": [
            "On parcels in the Lake Büyükçekmece drinking water basin, building may be limited according to protection zones; the plan notes and the basin regulation should be examined together.",
            "In older holiday complexes in Kumburgaz, Mimarsinan and the surrounding area, cooperative-based ownership and the status of common areas should be clarified in the land registry before the transformation decision.",
            "On alluvial or reclaimed ground near the coast and the lake shore, the need for ground improvement is determined by the survey report.",
        ],
        "extra_faq": [
            ("Can our holiday complex in Büyükçekmece be included in urban transformation?", "<p>It can. Holiday buildings that are not lived in all year can also apply for a risky building assessment. However, if there are many blocks in the complex, common areas, infrastructure and zoning rights concern the whole complex, so it is recommended that the owners set up a decision framework for the entire complex.</p>"),
        ],
    },
    "catalca": {
        "focus": "rural buildings, detached houses and village settlement areas",
        "summary": "In Çatalca, urban transformation starts with a risky building assessment under Law No. 6306; in buildings with more than one owner, the owners decide by a simple majority of their shares. In a district spread over large agricultural and forest areas, where low-rise and detached buildings predominate, transformation mostly takes the form of building-scale reconstruction or strengthening.",
        "notes": [
            "For detached and low-rise buildings there is often not enough additional zoning right for the flat-for-land model; turnkey construction or strengthening are more realistic options.",
            "In village settlement areas and on parcels outside the zoning plan, building conditions are subject to different legislation; the permitting authority and conditions should be determined in advance.",
            "On properties classified as agricultural land, building a house may require separate permission; the classification on the title deed should be checked.",
        ],
        "extra_faq": [
            ("Can I renew my single-owner detached house in Çatalca under Law No. 6306?", "<p>Yes. Single-owner buildings can also apply for a risky building assessment; in this case no majority decision is needed. For the support and exemptions offered after the risky building assessment, rely on the Ministry's current announcements.</p>"),
        ],
    },
    "cekmekoy": {
        "focus": "the forest boundary, the Ömerli basin and sloping parcels",
        "summary": "In Çekmeköy, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a district surrounded by forests and the Ömerli Dam basin that has developed rapidly in recent years, the parcel's position relative to the basin and forest boundaries, and its slope, determine the scale of the new project.",
        "notes": [
            "Parcels within the Ömerli basin protection zones may be subject to density and floor limits; the plan notes and the basin regulation should be assessed together.",
            "For parcels adjoining the forest boundary, building setbacks and forest legislation should also be checked.",
            "In sloping areas in and around Taşdelen, retaining and drainage measures should be added to the cost.",
        ],
        "extra_faq": [
            ("Can transformation be carried out if our building in Çekmeköy is in the basin area?", "<p>It can; however, the new building is built at the density allowed by the protection zone in which the parcel lies. As these limits may mean less area than the existing building, sharing discussions should take place after the zoning status is known.</p>"),
        ],
    },
    "esenler": {
        "focus": "area-based transformation, dense fabric and shared title deeds",
        "summary": "In Esenler, urban transformation proceeds under Law No. 6306 either building by building through a risky building assessment or area by area in declared risky areas; on both routes the owners decide by a simple majority of their shares. The fact that large parts of the district were included in area-based transformation in the past determines from the outset under which rules the process will proceed.",
        "notes": [
            "Confirm with the Provincial Directorate and the municipality whether your parcel is within a declared risky area; in risky areas the rules on plans, implementation and entitlement differ from building-based transformation.",
            "In dense and unplanned fabric, shared title deeds and undivided inherited shares are common; the accuracy of the list of owners is the basis of the decision process.",
            "On narrow streets, demolition and construction logistics and the safety of adjoining buildings should be planned in advance.",
        ],
        "extra_faq": [
            ("What changes if my building in Esenler is within a risky area?", "<p>In risky areas, transformation proceeds across the whole area according to the plan and implementation principles prepared by the authority; steps and entitlement rules different from stand-alone building-based transformation may apply. The parcel's current status should first be obtained officially.</p>"),
        ],
    },
    "esenyurt": {
        "focus": "rapid development, complexes with many owners and workmanship quality",
        "summary": "In Esenyurt, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In Esenyurt, one of Istanbul's most populous districts, most of the building stock was produced in a short time, so construction quality and ground conditions matter more than the building's age.",
        "notes": [
            "In buildings built in a short time, concrete quality and reinforcement work can vary greatly; a risk assessment provides accurate information even for a building that looks new.",
            "In complexes with many blocks and many independent units, owner communication, meetings and the notification process should be planned early.",
            "Zoning rights and ground conditions differ between low-rise buildings in old village centres and new high-rise blocks; neighbouring parcels should not be taken as a precedent.",
        ],
        "extra_faq": [
            ("Can our building in Esenyurt, considered new, turn out to be risky?", "<p>It can. The risky building assessment is not based on the building's age but on an analysis using concrete samples taken on site, reinforcement detection and ground information. Therefore, even if the building is recent, an assessment by a licensed firm is recommended if there is any doubt.</p>"),
        ],
    },
    "eyupsultan": {
        "focus": "the historic core, the Golden Horn shore and the watershed areas to the north",
        "summary": "In Eyüpsultan, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a district stretching from the historic core and the Golden Horn shore to the dense residential areas of Alibeyköy and, to the north, the forest and watershed areas of Göktürk and Kemerburgaz, building conditions change fundamentally from area to area.",
        "notes": [
            "In the historic fabric around the Eyüp Sultan Mosque and on the Golden Horn shore, conservation site and listing decisions determine the massing and facade of the new building; the approval of the regional conservation board is required.",
            "On parcels close to the Alibeyköy Dam basin and the forests to the north, there may be density limits.",
            "In villa and low-rise complexes in Göktürk and Kemerburgaz, transformation is mostly planned as turnkey construction or strengthening.",
        ],
        "extra_faq": [
            ("How is transformation planned in our villa complex in Eyüpsultan?", "<p>In villa and low-rise complexes the zoning rights are usually close to the existing building, so little area is left for flat-for-land. The turnkey model, in which the owners bear the construction cost, or strengthening if a technical report allows it, should be considered.</p>"),
        ],
    },
    "fatih": {
        "focus": "the Historic Peninsula, archaeological sites and listed buildings",
        "summary": "In Fatih, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares; however, as almost the whole district lies within the protected areas of the Historic Peninsula, conservation legislation is decisive. Urban and archaeological site decisions, listed buildings and skyline restrictions affect every stage of the new building.",
        "notes": [
            "In archaeological sites, foundation excavation may be carried out under the supervision of the museum directorate; if finds are discovered, work may stop and the schedule may get longer.",
            "The conservation zoning plan limits building height and massing according to the historic skyline; exceeding the existing area is usually not possible.",
            "For listed and masonry buildings, strengthening or restoration is carried out with a board-approved project.",
        ],
        "extra_faq": [
            ("What happens if historic remains are found during excavation in Fatih?", "<p>If a cultural asset is found during excavation, work is stopped and the relevant museum directorate is notified. Depending on the nature of the find, the regional conservation board decides; a design change may be needed. This risk should be taken into account when preparing the schedule and contract in archaeological sites.</p>"),
        ],
    },
    "gaziosmanpasa": {
        "focus": "sloping hillsides, unplanned development and area-based projects",
        "summary": "In Gaziosmanpaşa, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In a district that developed quickly and largely without planning on sloping land, some areas have been the subject of area-based transformation projects; so the parcel's status should be confirmed first.",
        "notes": [
            "Area-based transformation has been implemented in some areas such as Sarıgöl; find out from the Provincial Directorate and the municipality whether your parcel is within a risky area or a project area.",
            "On hillside parcels, retaining structures, excavation and drainage costs can make up a significant part of the new project's budget.",
            "Floors added without a permit and shared title deeds are issues that need to be clarified in sharing discussions.",
        ],
        "extra_faq": [
            ("Why can the transformation cost differ for our hillside building in Gaziosmanpaşa?", "<p>On sloping parcels, excavation volume, retaining walls and drainage measures may increase compared with flat parcels. These items become clear with the ground survey and the design; the flat-for-land ratio needs to be discussed on the basis of this information before the contract.</p>"),
        ],
    },
    "gungoren": {
        "focus": "adjoining buildings, buildings with workshops and tenant eviction",
        "summary": "In Güngören, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a district that is very densely built despite its small area, adjoining buildings and buildings with workshops in their basements and ground floors are the aspects of transformation that need the most planning.",
        "notes": [
            "With adjoining buildings, shoring measures to protect neighbouring structures during demolition and foundation excavation should be designed at the project stage.",
            "Notifications to tenants of workshops and shops in basements and ground floors, and the moving schedule, should be planned before the demolition process starts.",
            "Transformation by merging with neighbouring parcels can improve parking and floor plan efficiency; each building needs its own owners' decision.",
        ],
        "extra_faq": [
            ("How does transformation proceed if there are tenants in our building in Güngören?", "<p>The rules on ending the tenancy in a risky building are set out in Law No. 6306. Informing tenants early about the demolition schedule and planning the move for commercial tenants speeds up the process. For support for tenants, rely on the Ministry's current announcements.</p>"),
        ],
    },
    "kagithane": {
        "focus": "stream valley ground, hillside neighbourhoods and former industrial areas",
        "summary": "In Kağıthane, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. The valley floor ground of the Kağıthane Stream, the older residential neighbourhoods that developed on the slopes on either side, and former industrial parcels turning into housing determine the technical and zoning conditions of transformation in the district.",
        "notes": [
            "On parcels on the valley floor, alluvial ground and high groundwater may require special measures for the foundation system and basement floors.",
            "In older neighbourhoods on the slopes, narrow parcels, slopes and shared title deeds may occur together; block-level merging options should be considered.",
            "On former industrial parcels, the plan function and possible soil contamination should be checked before a residential project.",
        ],
        "extra_faq": [
            ("Why is the ground important for our building near the stream in Kağıthane?", "<p>In areas close to stream beds the ground is generally softer and the groundwater higher. This can increase the effect of an earthquake and may require measures such as bored piles or ground improvement in the new building. Definitive information is obtained with a parcel-specific ground survey.</p>"),
        ],
    },
    "pendik": {
        "focus": "airport height limits, the basin and coastal ground",
        "summary": "In Pendik, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a district stretching from the coast to Kurtköy and Kaynarca and, to the north, the Ömerli basin, the height limits around Sabiha Gökçen Airport and the basin and coastal conditions may determine the size of the new project.",
        "notes": [
            "In airport approach areas, building height may be limited for flight safety; these restrictions should be checked in addition to the rights in the zoning plan.",
            "In northern areas within the Ömerli basin protection zones, there may be density limits.",
            "On parcels close to the coast and reclaimed land, the ground survey determines the basement and foundation solution.",
        ],
        "extra_faq": [
            ("Will the number of floors be limited for our building near the airport in Pendik?", "<p>It may be. If the height limits set around the airport are more restrictive than the rights in the zoning plan, these limits apply. A height permit or opinion may need to be obtained from the relevant authority before design.</p>"),
        ],
    },
    "sancaktepe": {
        "focus": "a young district, buildings with a building registration certificate and basin boundaries",
        "summary": "In Sancaktepe, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In a district founded in 2008 that developed densely in a short time, buildings built before the zoning plan or registered with a building registration certificate, and areas close to the Ömerli basin, should be assessed separately.",
        "notes": [
            "A building registration certificate registers the existing building; it does not give the new building additional zoning rights. The new design is permitted according to the current zoning plan.",
            "In Samandıra and the northern areas, basin protection zones may limit density.",
            "In fast-developing areas zoning plan revisions may be frequent, so the current plan and plan amendments on public display should be followed.",
        ],
        "extra_faq": [
            ("If the zoning plan is changing in Sancaktepe, when should we start transformation?", "<p>Plan amendments on display or newly approved may change the parcel's building rights. The risky building assessment can be carried out without waiting; however, sharing and design discussions should take place once the applicable plan is final.</p>"),
        ],
    },
    "sariyer": {
        "focus": "the Bosphorus area, the forest boundary and 2B land",
        "summary": "In Sarıyer, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. As the building regime changes completely between the Bosphorus shore, the Belgrad Forest and northern villages, and the dense areas of Maslak and Ayazağa, which area the parcel lies in is the first thing to determine.",
        "notes": [
            "In the Bosphorus shoreline, foreground and background zones, the Bosphorus Law limits building height and area; more than the existing rights is often not possible.",
            "On land adjoining the forest boundary or classified as 2B, the title deed and zoning status are preconditions for transformation.",
            "On the sloping Bosphorus hillsides, retaining structures and landslide measures can increase the cost considerably.",
        ],
        "extra_faq": [
            ("Could the new building be smaller for our building near the Bosphorus in Sarıyer?", "<p>It could. The plan and regulation conditions in force in the Bosphorus area may be more restrictive than in the period when the old building was built. For this reason, no sharing or financing decision should be made before the area of the new building is known from the zoning status document.</p>"),
        ],
    },
    "silivri": {
        "focus": "holiday complexes, coastal ground and a low-rise building stock",
        "summary": "In Silivri, urban transformation starts with a risky building assessment under Law No. 6306; in buildings with more than one owner, the owners decide by a simple majority of their shares. In Silivri, made up of the district centre, holiday complexes spread along the coast and rural settlements, the building stock is mostly low-rise and the ground conditions on the Marmara coast should be examined separately.",
        "notes": [
            "On parcels on the coast, the shoreline boundary and coastal legislation may limit building conditions.",
            "As additional zoning rights are limited in low-rise holiday complexes, turnkey construction or strengthening is often more realistic than flat-for-land.",
            "On alluvial or reclaimed ground near the coast, the ground survey determines the foundation system and the cost.",
        ],
        "extra_faq": [
            ("Should we have a risky building assessment carried out for our holiday home in Silivri?", "<p>If there are doubts about construction quality, damp and corrosion damage or later alterations, an assessment provides accurate information. If the result is negative, the owners can consider reconstruction or strengthening depending on the building's size and zoning rights.</p>"),
        ],
    },
    "sultanbeyli": {
        "focus": "title deed and ownership issues, unplanned development and the basin",
        "summary": "In Sultanbeyli, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In a district that developed quickly and largely without planning, the extent to which ownership is registered on title deeds, shared title deeds and proximity to the Ömerli basin are the most important preconditions for transformation.",
        "notes": [
            "On parcels with an allocation document instead of a title deed, a shared title deed, or a mismatch between actual use and ownership, the ownership situation should be clarified first; permit and title deed procedures depend on it.",
            "In areas within the Ömerli basin, density and building conditions may be limited by basin rules.",
            "For buildings built before the plan, the new zoning plan may have changed the parcel boundaries; the land readjustment share and dedication status should be checked.",
        ],
        "extra_faq": [
            ("Can our building with a shared title deed in Sultanbeyli be transformed?", "<p>It can; the decision is taken by a simple majority of co-owners in proportion to their shares. However, if the actual use of the parcel does not match the shares on the title deed, the sharing becomes open to dispute. The first step is therefore to identify all co-owners and shares from the current title deed record.</p>"),
        ],
    },
    "sultangazi": {
        "focus": "sloping neighbourhoods, shared title deeds and proximity to the basin",
        "summary": "In Sultangazi, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a district founded in 2008 that developed rapidly on sloping land, shared title deeds, unpermitted floors and proximity to the basin and forest areas to the north are the main headings of transformation planning.",
        "notes": [
            "With shared title deeds and undivided inherited shares, identifying the list of owners from the current title deed record is essential for the validity of the decision process.",
            "On sloping parcels, retaining and excavation costs can directly affect the flat-for-land ratio.",
            "On parcels close to the basin and forest boundary in the north, building restrictions should be checked from the plan notes.",
        ],
        "extra_faq": [
            ("How does an apartment not yet divided among heirs take part in the decision in Sultangazi?", "<p>With undivided inherited shares, each heir takes part in the decision in proportion to their share on the title deed. Identifying all heirs and having correct notification addresses reduces the risk of later objections; if necessary, inheritance and transfer procedures should be completed in advance.</p>"),
        ],
    },
    "sile": {
        "focus": "the Black Sea coast, forest areas and rural buildings",
        "summary": "In Şile, urban transformation starts with a risky building assessment under Law No. 6306; in buildings with more than one owner, the owners decide by a simple majority of their shares. In a low-density district made up of the Black Sea coast, large forest areas and village settlements, transformation mostly takes the form of rebuilding or strengthening detached and low-rise buildings.",
        "notes": [
            "On parcels close to the shoreline boundary, dunes and forest areas, building is restricted by separate legislation; the parcel's classification and restrictions should be determined in advance.",
            "In village settlement areas, permit conditions differ from areas with a zoning plan.",
            "In the humid coastal climate, corrosion and material fatigue may be pronounced in older buildings; the technical inspection should cover this damage as well.",
        ],
        "extra_faq": [
            ("Can we rebuild our house near a forest area in Şile?", "<p>If the parcel's title deed classification and zoning status allow it, rebuilding is possible; however, proximity to the forest boundary may affect setbacks and building conditions. The zoning status should be obtained from the municipality before the design is prepared.</p>"),
        ],
    },
    "sisli": {
        "focus": "listed apartment buildings, mixed office-residential buildings and dense fabric",
        "summary": "In Şişli, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. Historic apartment buildings in areas such as Nişantaşı and Kurtuluş, mixed office-residential buildings around Mecidiyeköy and dense older neighbourhoods lead to very different forms of transformation in the district.",
        "notes": [
            "For listed apartment buildings or those within an urban conservation site, the type of intervention depends on the approval of the regional conservation board; strengthening while preserving the facade and massing may be considered.",
            "In buildings with both office and residential units, different expectations and rental incomes affect the decision process; sharing principles should be put in writing from the outset.",
            "In dense fabric, adjoining buildings, narrow streets and traffic restrictions determine site planning.",
        ],
        "extra_faq": [
            ("Strengthening or reconstruction for our listed apartment building in Şişli?", "<p>For listed buildings the decision lies with the regional conservation board, and strengthening or restoration that preserves the original building usually comes to the fore. For unlisted buildings, the choice is made on the basis of a technical report, the zoning rights and a cost comparison.</p>"),
        ],
    },
    "tuzla": {
        "focus": "proximity to industrial zones, coastal reclamation and new complexes",
        "summary": "In Tuzla, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. As organised industrial and shipyard zones, reclaimed and alluvial ground along the coast and new residential complexes coexist, the parcel's plan function and ground conditions are the basic inputs determining transformation in the district.",
        "notes": [
            "On parcels adjoining industrial areas, the zoning plan function and safety distances may affect residential development; the plan notes should be read carefully.",
            "On reclaimed and alluvial ground on the coast, the need for ground improvement should be determined early with a survey report.",
            "In fast-developing areas in and around Aydınlı, buildings with a building registration certificate and plan revisions should also be checked.",
        ],
        "extra_faq": [
            ("Is residential reconstruction possible for our building near the industrial zone in Tuzla?", "<p>It is possible if the parcel's function in the zoning plan is residential. On some parcels the plan function may be industrial, storage or mixed; in that case a residential project cannot be built or a plan amendment is needed. The zoning status document gives the definitive answer to this question.</p>"),
        ],
    },
    "umraniye": {
        "focus": "dense older neighbourhoods, plan amendments and slopes",
        "summary": "In Ümraniye, urban transformation proceeds through a risky building assessment under Law No. 6306 and a decision taken by the owners by a simple majority of their shares. In a fast-growing district where dense older residential neighbourhoods and new commercial and office axes developed side by side, the effect of plan amendments on the parcel's building rights can be decisive in the transformation decision.",
        "notes": [
            "Plan amendments around main roads may have changed the function or density of some parcels; the current zoning status should be taken as the basis.",
            "In older neighbourhoods, narrow parcels, unpermitted floors and shared title deeds may occur together; block-level merging options should be considered.",
            "In sloping areas, retaining and excavation costs should be clarified before the flat-for-land ratio is discussed.",
        ],
        "extra_faq": [
            ("Is transformation together with neighbouring blocks more advantageous in Ümraniye?", "<p>Merging several parcels can provide a more orderly layout, shared parking and efficient floor plans. However, the owners of each parcel take a separate decision and the merger must comply with the zoning plan; joint projects therefore require a longer preparation process.</p>"),
        ],
    },
    "zeytinburnu": {
        "focus": "the land walls conservation area, coastal ground and an older building stock",
        "summary": "In Zeytinburnu, urban transformation starts with a risky building assessment under Law No. 6306 and the owners decide by a simple majority of their shares. In Zeytinburnu, one of the districts in Istanbul where transformation came onto the agenda early, the older and dense building stock, the coastal ground and the conservation area of the historic land walls should be assessed together.",
        "notes": [
            "On parcels close to the historic land walls, conservation area boundaries and the decisions of the regional conservation board may limit building height and development.",
            "On reclaimed or alluvial ground near the coast, the ground survey determines the foundation solution and the cost.",
            "On parcels with former industrial and workshop uses, the zoning function and possible soil contamination should be checked before a residential project.",
        ],
        "extra_faq": [
            ("Can transformation be carried out for our building near the city walls in Zeytinburnu?", "<p>It can; however, if the parcel is within the conservation area of the walls or its interaction zone, the height and massing of the new building are determined by the decisions of the regional conservation board and the conservation plan. The zoning status document and board decisions should be examined before the design.</p>"),
        ],
    },
}

AR = {
    "bakirkoy": {
        "focus": "الشريط الساحلي والمناطق المحمية والوضع التنظيمي",
        "summary": "يبدأ التحول الحضاري في باكركوي، كما في مناطق إسطنبول الأخرى، بتحديد المبنى الخطر وفق القانون رقم 6306، ويمضي بقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ولأن الشريط الساحلي والمناطق المحمية وشروط المخطط التنظيمي في المنطقة قد تؤثر مباشرةً في ارتفاع المبنى الجديد وكثافته، فمن المهم توضيح الوضع التنظيمي في البداية.",
        "notes": [
            "في القطع القريبة من البحر قد يقيّد خط الساحل وتشريعات السواحل شروط البناء.",
            "قد توجد في بعض المناطق مثل يشيل كوي مبانٍ مسجلة أو مواقع أثرية، وفي هذه المناطق تُطبَّق إجراءات مجلس الحماية الإقليمي.",
            "إذا كانت المساحة القانونية للمبنى الحالي أعلى من الحقوق التي يمنحها المخطط التنظيمي الجديد فقد يصعب التقاسم بنموذج الشقق مقابل الأرض، ولذلك تُعدّ وثيقة الوضع التنظيمي أول مدخلات التحليل الأولي.",
        ],
        "extra_faq": [
            ("من أين أعرف الوضع التنظيمي لعقاري في باكركوي؟", "<p>يُعرف الوضع التنظيمي وملاحظات المخطط من أقسام التنظيم في بلدية باكركوي أو من خدمات الاستعلام التنظيمي الإلكترونية التابعة للبلدية. وللقطع الواقعة في مناطق محمية يجب أيضًا دراسة قرارات مجلس الحماية الإقليمي المختص.</p>"),
        ],
    },
    "bahcelievler": {
        "focus": "المباني المتلاصقة والقطع الضيقة وحلول مواقف السيارات",
        "summary": "يبدأ التحول الحضاري في باهتشلي إيفلر بتحديد المبنى الخطر وفق القانون رقم 6306، ثم يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم، ويلي ذلك العقد والهدم والترخيص والبناء. وفي الشوارع المكتظة بالبناء ذات المباني المتلاصقة والقطع الضيقة تُعدّ مواقف السيارات والملاجئ ومسافات الارتداد أبرز ما يحدد كفاءة المشروع الجديد.",
        "notes": [
            "في القطع الضيقة ذات المباني المتلاصقة قد يتعذر توفير مواقف السيارات المطلوبة ضمن المشروع، فيجب دراسة دفع بدل المواقف أو الدمج مع القطع المجاورة.",
            "قد يتيح التحول مع المباني المجاورة عبر دمج البلوكات أو القطع قبوًا مشتركًا ومخططات طوابق أكفأ، لكن كل مبنى يحتاج إلى قرار مستقل من مالكيه.",
            "في المباني المتلاصقة يجب التخطيط في مرحلة المشروع لأعمال التدعيم وتدابير التربة لحماية المباني المجاورة أثناء الهدم والحفر.",
        ],
        "extra_faq": [
            ("هل يمكننا إجراء التحول مع المبنى المجاور في باهتشلي إيفلر؟", "<p>نعم، إذا كان دمج القطع متوافقًا مع المخطط التنظيمي. يتخذ مالكو كل مبنى قرارهم بالأغلبية المطلقة، وتُنفَّذ إجراءات الدمج والتطبيق التنظيمي والطابو بشكل منفصل.</p>"),
        ],
    },
    "kadikoy": {
        "focus": "المناطق الخطرة ومناطق الحماية وقيمة الأرض",
        "summary": "يجري التحول الحضاري في كاديكوي وفق القانون رقم 6306 إما على مستوى المبنى عبر تحديد المبنى الخطر، أو على مستوى المنطقة في المناطق المعلنة خطرة، وفي الحالتين يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. ويُعدّ إعلان بعض أجزاء المنطقة مناطق خطرة في الماضي، إلى جانب المناطق المحمية، أول ما يحدد المسار الذي ستسلكه العملية.",
        "notes": [
            "أُدرجت بعض المناطق مثل فكرتبه ضمن المناطق الخطرة في الماضي. تحقّق من المديرية والبلدية مما إذا كانت قطعتك داخل منطقة خطرة، فقواعد التطبيق في المنطقة الخطرة تختلف عن التحول على مستوى المبنى.",
            "قد توجد في مناطق مثل مودا ومحيطها مبانٍ مسجلة وحدود مواقع أثرية، وعندها تلزم موافقة مجلس الحماية الإقليمي.",
            "في المناطق التي ترتفع فيها قيمة الأرض يجب تقييم نسبة التقاسم في نموذج الشقق مقابل الأرض مع حقوق البناء والموقع.",
        ],
        "extra_faq": [
            ("هل تتغير الإجراءات إذا كان مبناي في كاديكوي ضمن منطقة خطرة؟", "<p>نعم. في المناطق المعلنة خطرة يُخطَّط التطبيق على مستوى المنطقة ويكون دور الجهة الإدارية أبرز، وقد تُطبَّق خطوات مختلفة عن إجراءات المبنى الخطر على مستوى المبنى. ويجب أولًا التحقق رسميًا من وضع القطعة.</p>"),
        ],
    },
    "kartal": {
        "focus": "اختلاف التربة والانحدار بين الساحل والمنحدرات",
        "summary": "يبدأ التحول الحضاري في كارتال بتحديد المبنى الخطر وفق القانون رقم 6306، ويمضي بقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ولأن ظروف التربة والطبوغرافيا قد تختلف اختلافًا واضحًا بين المناطق الساحلية والمنحدرات، فإن دراسة التربة والمخطط التنظيمي هما أكثر المدخلات تأثيرًا في تكلفة المشروع ومدته.",
        "notes": [
            "في القطع المنحدرة قد تؤثر جدران الاستناد وتكاليف الحفر تأثيرًا كبيرًا في ميزانية المشروع الجديد.",
            "في المنطقة الساحلية تُطبَّق تشريعات السواحل، وفي القطع القريبة من الأراضي المردومة يجب تقييم الحاجة إلى تحسين التربة بتقارير الدراسات.",
            "في المناطق القريبة من محاور النقل الرئيسية قد تكون تعديلات المخطط التنظيمي قد غيّرت شروط البناء، فيجب الحصول على ملاحظات المخطط الحالية من البلدية.",
        ],
        "extra_faq": [
            ("لماذا تُعدّ دراسة التربة مهمة في كارتال؟", "<p>تحدد دراسة التربة نظام أساسات المبنى الجديد، وعند الحاجة طريقة تحسين التربة. وفي الأراضي المنحدرة أو المردومة قد تؤثر هذه البنود في التكلفة الإجمالية، لذا يجب معرفتها قبل توقيع العقد.</p>"),
        ],
    },
    "kucukcekmece": {
        "focus": "تربة البحيرة ومجاري الأودية والمجمعات متعددة المباني",
        "summary": "يبدأ التحول الحضاري في كوتشوك تشكمجة بتحديد المبنى الخطر وفق القانون رقم 6306، ثم يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم، ويُنفَّذ المشروع بعد الحصول على الرخصة من البلدية. وفي هذه المنطقة الواسعة تختلف ظروف التربة بين المناطق القريبة من البحيرة ومجاري الأودية والمناطق ذات التربة الصلبة، لذا تكون الدراسة الخاصة بالقطعة حاسمة.",
        "notes": [
            "في القطع المحيطة ببحيرة كوتشوك تشكمجة والقريبة من مجاري الأودية قد تحدد نتائج دراسة التربة نظام الأساسات والتكلفة.",
            "لوجود مخططات تنظيمية من فترات مختلفة في أنحاء المنطقة، يجب دراسة الفرق بين المساحة الحالية وحقوق المخطط الجديد لكل قطعة على حدة.",
            "في المجمعات متعددة المباني يجب التخطيط منذ البداية لتحويل المباني معًا أو كلٍّ على حدة، من حيث المساحات المشتركة ومواقف السيارات.",
        ],
        "extra_faq": [
            ("هل يمكن تحويل مباني مجمّعنا في كوتشوك تشكمجة كلٍّ على حدة؟", "<p>يمكن إجراء تحديد المبنى الخطر لكل مبنى على حدة، لكن في المباني القائمة على قطعة مشتركة تؤثر حلول التنظيم والمساحات المشتركة ومواقف السيارات في المجمع بأكمله. لذلك يُنصح بأن يتفق المالكون على خارطة طريق للمجمع كله.</p>"),
        ],
    },
    "uskudar": {
        "focus": "قانون البوسفور وقيود المناطق التاريخية",
        "summary": "يجري التحول الحضاري في أسكدار عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي المناطق القريبة من البوسفور قد تحدد قيود البناء بموجب قانون البوسفور، وفي المناطق التاريخية إجراءات مجلس الحماية، حجمَ المبنى الجديد وجدوله الزمني.",
        "notes": [
            "في مناطق ساحل البوسفور والواجهة الأمامية والخلفية يقيّد قانون البوسفور رقم 2960 والمخططات التنظيمية ذات الصلة البناء، وكثيرًا ما يتعذر تجاوز الحقوق الحالية.",
            "قد توجد في الأحياء ذات النسيج التاريخي مبانٍ مسجلة ومواقع أثرية، وقد تطيل إجراءات موافقة مجلس الحماية الإقليمي الجدول الزمني.",
            "حيث تكون حقوق البناء محدودة قد يكون خيار تسليم المفتاح أو التدعيم أكثر واقعية من نموذج الشقق مقابل الأرض.",
        ],
        "extra_faq": [
            ("هل التحول ممكن لمبناي الواقع في منطقة البوسفور في أسكدار؟", "<p>ممكن، لكن قانون البوسفور والمخططات ذات الصلة تقيّد ارتفاع المبنى الجديد ومساحته. لذلك ينبغي أن يكون الهدف مبنى آمنًا ضمن الحقوق الحالية بدلًا من انتظار طوابق أو شقق إضافية، وأن يُختار نموذج التمويل على هذا الأساس.</p>"),
        ],
    },
    "maltepe": {
        "focus": "القطع المنحدرة والشريط الساحلي والفروق التنظيمية",
        "summary": "يبدأ التحول الحضاري في مالتبه بتحديد المبنى الخطر وفق القانون رقم 6306، ويستمر بقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ولأن ظروف التربة والتنظيم تختلف بين الشريط الساحلي والمناطق المنحدرة في الشمال، يُدرس موقع القطعة وملاحظات المخطط أولًا في التحليل الأولي.",
        "notes": [
            "في القطع المنحدرة وعلى السفوح تؤثر جدران الاستناد وتكاليف الحفر في الميزانية، فينبغي إجراء دراسة التربة في مرحلة مبكرة.",
            "في المناطق القريبة من البحر قد تؤثر تشريعات السواحل وظروف المياه الجوفية في حلول القبو ومواقف السيارات.",
            "قد توجد قرارات تنظيمية مختلفة في الشارع نفسه، فلا ينبغي اعتبار ما نُفّذ في المباني المجاورة سابقةً لقطعتك.",
        ],
        "extra_faq": [
            ("بُني المبنى المجاور في مالتبه بطوابق أكثر، فهل يمكننا ذلك أيضًا؟", "<p>تتحدد حقوق البناء لكل قطعة وفق ملاحظات مخططها الخاصة. وقد يعود عدد طوابق المبنى المجاور إلى قرار تنظيمي مختلف أو مساحة قطعة مختلفة أو فترة مختلفة، والمعلومة الدقيقة تؤخذ من وثيقة الوضع التنظيمي.</p>"),
        ],
    },
    "avcilar": {
        "focus": "تجربة زلزال 1999 وتغيّر ظروف التربة",
        "summary": "يجري التحول الحضاري في أفجيلار عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي أفجيلار، إحدى المناطق التي تركزت فيها الأضرار في إسطنبول خلال زلزال مرمرة عام 1999، تتغير ظروف التربة من حي إلى آخر، لذا تكون دراسة التربة الخاصة بالقطعة حاسمة في تصميم المبنى الجديد.",
        "notes": [
            "قد تتغير ظروف التربة خلال مسافات قصيرة، فلا ينبغي اعتبار نتيجة دراسة القطعة المجاورة كافية لقطعتك.",
            "إذا لزم تحسين التربة أو نظام أساسات خاص فقد تؤثر هذه التكلفة في نسبة التقاسم بنموذج الشقق مقابل الأرض، فيجب توضيحها قبل العقد.",
            "في المناطق القريبة من الساحل والبحيرة يجب أيضًا التحقق من تشريعات السواحل وملاحظات المخطط.",
        ],
        "extra_faq": [
            ("بُني مبناي في أفجيلار بعد عام 1999، فهل يمكن أن يكون خطرًا؟", "<p>نعم، يمكن. فسنة البناء وحدها ليست حاسمة، إذ تؤثر جودة الخرسانة وتفاصيل التسليح والتربة والتعديلات اللاحقة في أداء المبنى. ولا تُعرف النتيجة القاطعة إلا بتحديد المبنى الخطر الذي تجريه مؤسسة مرخّصة.</p>"),
        ],
    },
    "adalar": {
        "focus": "الموقع الأثري والقصور الخشبية المسجلة ولوجستيات النقل البحري",
        "summary": "يجري التحول الحضاري في أضالار قانونيًا عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم، غير أن الإطار الأساسي الذي يحدد التطبيق هو تشريعات الحماية. وبسبب وضع الجزر موقعًا أثريًا وكثرة المباني الخشبية المسجلة، كثيرًا ما يُطرح هنا التدعيم أو الترميم بدلًا من الهدم وإعادة البناء.",
        "notes": [
            "يقع معظم الجزر ضمن موقع أثري، وترتبط شروط البناء بالمخطط التنظيمي الهادف إلى الحماية وبقرارات مجلس الحماية الإقليمي، ولا يكون توقع زيادة الطوابق أو المساحة واقعيًا في الغالب.",
            "حتى لو ثبت أن المبنى المسجل خطر فقد لا يكون هدمه وإعادة بنائه بحرية ممكنًا، وتُنفَّذ مشاريع الرفع المساحي وإعادة التأهيل والترميم بموافقة المجلس.",
            "لأن نقل المواد والآليات يتم بحرًا وبتصاريح مركبات محدودة، يجب التخطيط للوجستيات الموقع بندًا مستقلًا في الميزانية والجدول الزمني.",
        ],
        "extra_faq": [
            ("هل يمكن إجراء التحول الحضاري لقصرنا الخشبي المسجل في أضالار؟", "<p>في المباني المسجلة تسير الإجراءات وفق تشريعات حماية الممتلكات الثقافية. ويمكن طلب تحديد ما إذا كان المبنى خطرًا، لكن نوع التدخل (التدعيم أو الترميم أو إعادة البناء المطابق للأصل) يتوقف على موافقة مجلس الحماية الإقليمي. ويجب أولًا معرفة وضع تسجيل المبنى ومجموعة الحماية التي ينتمي إليها.</p>"),
        ],
    },
    "arnavutkoy": {
        "focus": "المباني الحاصلة على شهادة تسجيل البناء ومحيط الأحواض المائية والمطار",
        "summary": "يبدأ التحول الحضاري في أرناؤوط كوي بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تضم مساحات ريفية واسعة وقرى ومناطق سكنية سريعة النمو، يكون السؤال الأول الذي يحدد شروط التحول هو ما إذا كان المبنى داخل المخطط التنظيمي ووضعه القانوني.",
        "notes": [
            "في المباني المسجلة بشهادة تسجيل البناء لا تمنح الشهادة المبنى الجديد حقوق بناء تلقائيًا، إذ يُرخَّص المشروع الجديد وفق المخطط التنظيمي النافذ.",
            "في المناطق القريبة من أحواض مياه الشرب والغابات قد يُقيَّد البناء وفق أحزمة الحماية، فيجب التحقق من ملاحظات المخطط لمعرفة الحزام الذي تقع فيه القطعة.",
            "قد توجد قيود على الارتفاع حول مطار إسطنبول لأسباب تتعلق بسلامة الطيران، فيجب مراعاة هذه القيود أيضًا عند حساب عدد الطوابق.",
        ],
        "extra_faq": [
            ("هل يمكن إدخال مبنانا الحاصل على شهادة تسجيل البناء في أرناؤوط كوي في التحول؟", "<p>نعم. يمكن إجراء تحديد المبنى الخطر بصرف النظر عن وضع ترخيص المبنى. لكن لأن المبنى الجديد سيُصمَّم وفق المخطط التنظيمي النافذ، فلا ينبغي افتراض توفير المساحة الحالية كاملة في المشروع الجديد، ويجب مناقشة التقاسم على هذا الأساس.</p>"),
        ],
    },
    "atasehir": {
        "focus": "مباني التعاونيات والأحياء القديمة والمجمعات السكنية",
        "summary": "يجري التحول الحضاري في أتاشهير عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ولأن المباني المرتفعة الجديدة تجاور أنسجة أقدم مثل إيجرين كوي وكايش داغ وكوتشوك باقال كوي، تختلف الحاجة إلى التحول وإمكاناته اختلافًا واضحًا من حي إلى آخر.",
        "notes": [
            "قد لا تكون المباني القديمة التي شيّدتها التعاونيات قد انتقلت إلى ملكية الطوابق، أو قد تكون سنداتها مشاعة، فلا ينبغي بدء عملية القرار قبل استخراج قائمة المالكين وحصص الأرض محدّثةً من الطابو.",
            "لأن مساحات القطع قد تكون صغيرة في الأحياء القديمة، يجب أن يتضح مبكرًا كيف ستُلبّى متطلبات مواقف السيارات والملاجئ في المشروع الجديد.",
            "في القطع المنحدرة عند سفوح كايش داغ قد تؤثر تكاليف الحفر وجدران الاستناد في الميزانية.",
        ],
        "extra_faq": [
            ("كيف يُتخذ القرار في مبنى بسند مشاع ودون حق ارتفاق طابقي في أتاشهير؟", "<p>في السند المشاع أيضًا يُتخذ القرار بالأغلبية المطلقة للشركاء وفق نسب حصصهم في سجل الطابو. والمهم تحديد جميع الشركاء وحصصهم بدقة وفق سجلات الطابو الحالية، وتدخل في هذا الحساب أيضًا حصص الإرث غير المقسومة.</p>"),
        ],
    },
    "bagcilar": {
        "focus": "البناء الكثيف والطوابق غير المرخّصة والقطع الضيقة",
        "summary": "يبدأ التحول الحضاري في باغجلار بتحديد المبنى الخطر وفق القانون رقم 6306، ثم يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم، ويُشيَّد المبنى الجديد بعد الحصول على الرخصة من البلدية. وفي منطقة شهدت بناءً سريعًا وكثيفًا، تُعدّ الطوابق المضافة دون ترخيص والقطع الضيقة المتلاصقة أكثر المسائل حساسية في تحديد التقاسم في المشروع الجديد.",
        "notes": [
            "الطوابق المضافة لاحقًا دون ترخيص لا تُعدّ حقًا تلقائيًا في المشروع الجديد، فالأساس هو المخطط التنظيمي. ويجب أن يتفق المالكون صراحةً على كيفية احتساب هذه الطوابق في التقاسم.",
            "في القطع الضيقة ذات المباني المتلاصقة قد يتعذر توفير مواقف السيارات المطلوبة ضمن المشروع، فيجب المقارنة بين دمج القطع ودفع بدل المواقف.",
            "في المباني التي تضم محلات وورشًا في الطابق الأرضي يجب التخطيط لجدول انتقال المالكين والمستأجرين التجاريين في مرحلة العقد.",
        ],
        "extra_faq": [
            ("بعض طوابق مبنانا في باغجلار غير مرخّصة، فهل يمكن إجراء التحول مع ذلك؟", "<p>نعم. تحديد المبنى الخطر مستقل عن وضع الترخيص. أما المبنى الجديد فيُرخَّص وفق المخطط التنظيمي النافذ، لذلك لا ينبغي افتراض أن للطوابق غير المرخّصة مقابلًا في المشروع الجديد، ويجب مناقشة نسبة التقاسم بعد اتضاح حقوق البناء.</p>"),
        ],
    },
    "basaksehir": {
        "focus": "المجمعات الحديثة نسبيًا والمشاريع متعددة المباني ومناطق الأحواض المائية",
        "summary": "يجري التحول الحضاري في باشاك شهير، كما في المناطق الأخرى، عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ورغم أن المخزون العمراني أحدث من متوسط إسطنبول، فإن الأنسجة الأقدم مثل ألتين شهير وشاهين تبه والمجمعات المبنية قبل لائحة الزلازل الحالية تحتاج إلى تقييم مستقل.",
        "notes": [
            "في المباني الحديثة نسبيًا أيضًا تحدد اللائحة السارية وقت البناء وجودة الخرسانة والرقابة على التنفيذ أداء المبنى في الزلازل، وسنة البناء وحدها ليست مؤشرًا على الأمان.",
            "في المجمعات متعددة المباني تعني المساحات المشتركة ومواقف السيارات وخطة الإدارة المجمع كله، لذا تلزم خارطة طريق للمجمع بأكمله حتى لو اتُّخذت القرارات لكل مبنى على حدة.",
            "في القطع القريبة من حوض مياه الشرب والمناطق المحمية في الشمال يجب التحقق من شروط البناء عبر ملاحظات المخطط.",
        ],
        "extra_faq": [
            ("هل يلزم تقييم المخاطر لمبنانا في باشاك شهير المبني بعد عام 2000؟", "<p>ليس إلزاميًا، لكن إن وُجدت شكوك حول جودة الخرسانة أو التسليح أو التعديلات اللاحقة فإن تحديد المبنى الخطر أو تحليل الأداء يوفّر معلومات دقيقة. وقد تُظهر النتيجة أن المطلوب هو التدعيم بدلًا من الهدم وإعادة البناء، أو أنه لا حاجة إلى أي إجراء.</p>"),
        ],
    },
    "bayrampasa": {
        "focus": "المباني المختلطة السكنية التجارية وقطع الصناعة القديمة",
        "summary": "يبدأ التحول الحضاري في بايرام باشا بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تطوّر فيها السكن والتجارة والصناعات الصغيرة جنبًا إلى جنب، تبرز في تخطيط التحول المباني المختلطة التي تضم محلات أو ورشًا في طوابقها السفلى، والوظيفة التنظيمية لقطع الصناعة القديمة.",
        "notes": [
            "في المباني المختلطة تؤثر حصص أصحاب المحلات في الأرض مباشرةً في أغلبية القرار، فيجب مناقشة موقع الوحدات التجارية وحجمها في المشروع الجديد منذ البداية.",
            "في القطع التي استُخدمت للصناعة أو التخزين قد لا تكون الوظيفة في المخطط التنظيمي سكنية، فلا ينبغي افتراض مشروع سكني قبل التحقق من وظيفة المخطط.",
            "في القطع القريبة من الشوارع الرئيسية وخطوط السكك قد تؤثر تعديلات المخطط وقيود المرور في تخطيط موقع العمل.",
        ],
        "extra_faq": [
            ("كيف تُحتسب المحلات الواقعة أسفل مبنانا في بايرام باشا عند اتخاذ القرار؟", "<p>المحلات أيضًا وحدات مستقلة، ويشارك مالكوها في القرار بنسبة حصصهم في الأرض المسجلة في الطابو. ولأن الأساس هو حصة الأرض لا عدد الطوابق أو الأشخاص، فقد تكون الوحدات التجارية ذات الحصص الكبيرة حاسمة في تكوين الأغلبية.</p>"),
        ],
    },
    "besiktas": {
        "focus": "قيود البوسفور وارتفاع قيمة الأرض والعمارات القديمة",
        "summary": "يجري التحول الحضاري في بشكتاش عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ففي الأحياء الواقعة على ساحل البوسفور يحدد قانون البوسفور، وفي العمارات القديمة بمناطق مثل لفنت وإتيلر احتمالُ أن يكون المبنى الحالي أكبر مما يسمح به المخطط التنظيمي، حجمَ المشروع ونموذج تمويله.",
        "notes": [
            "في أحياء منطقة البوسفور مثل أورتاكوي وبيبك وكوروتشيشمه يقيّد قانون البوسفور رقم 2960 والمخططات ذات الصلة البناء، وقد لا يكون الحفاظ على المساحة الحالية ممكنًا دائمًا.",
            "حيث ترتفع قيمة الأرض وتكون حقوق البناء الإضافية محدودة، قد يكون نموذج تسليم المفتاح (الذي يتحمل فيه المالكون تكلفة البناء) أكثر قابلية للتطبيق من نموذج الشقق مقابل الأرض.",
            "في القطع الواقعة ضمن حدود المباني المسجلة والمواقع الأثرية يجب إضافة موافقة مجلس الحماية الإقليمي إلى الجدول الزمني.",
        ],
        "extra_faq": [
            ("لماذا يبرز نموذج تسليم المفتاح بدلًا من الشقق مقابل الأرض في بشكتاش؟", "<p>في نموذج الشقق مقابل الأرض تُغطّى تكلفة المقاول بالوحدات التي يحتفظ بها في المشروع الجديد. فإذا لم تزد حقوق البناء أو نقصت، كانت المساحة المتبقية للمقاول محدودة. وعندها قد يكون نموذج تسليم المفتاح، الذي يدفع فيه المالكون تكلفة البناء، الطريق الأكثر واقعية للحفاظ على المساحات الحالية.</p>"),
        ],
    },
    "beykoz": {
        "focus": "الغابات وأراضي 2B والبوسفور ومناطق القرى",
        "summary": "يبدأ التحول الحضاري في بيكوز بتحديد المبنى الخطر وفق القانون رقم 6306، ويمضي بقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ولأن معظم المنطقة غابات ومناطق محمية وساحلها يقع ضمن منطقة البوسفور، يجب أولًا توضيح صفة القطعة في سند الطابو ونظام البناء الذي تخضع له.",
        "notes": [
            "في الأراضي المُخرَجة من صفة الغابة (2B) أو في مناطق القرى تُعدّ صفة الطابو والوضع التنظيمي أول ما يحدد إمكانية التحول.",
            "في مناطق الساحل والواجهة الأمامية يقيّد قانون البوسفور ارتفاع المبنى ومساحته، فينبغي أن يكون الهدف مبنى آمنًا لا طوابق إضافية.",
            "في المناطق السكنية الأكثر كثافة مثل كافاجيك وتشوبوكلو قد تزيد القطع المنحدرة تكاليف الحفر وجدران الاستناد.",
        ],
        "extra_faq": [
            ("هل التحول ممكن لمبنانا القائم على أرض 2B في بيكوز؟", "<p>يجب أولًا معرفة سجل الطابو للعقار ووضعه التنظيمي الحالي. ففي القطع التي لها سند طابو ومخطط تنظيمي تسير الإجراءات كما في المباني الأخرى، أما في المناطق التي لم تتضح ملكيتها أو مخططها فلا يمكن الحصول على رخصة، لذا لا ينبغي اعتماد خطة التحول قبل حل هذه المسائل.</p>"),
        ],
    },
    "beylikduzu": {
        "focus": "المجمعات المرتفعة والمنحدرات الساحلية والمباني كثيرة المالكين",
        "summary": "يجري التحول الحضاري في بيليك دوزو عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة بُني معظمها خلال الثلاثين عامًا الأخيرة تغلب المجمعات المرتفعة متعددة المباني، أما في المنحدرات القريبة من الساحل فيجب دراسة التربة واستقرار المنحدرات لكل قطعة على حدة.",
        "notes": [
            "في المباني المرتفعة التي تضم وحدات مستقلة كثيرة يكثر عدد المالكين، وإذا لم تُخطَّط عمليات التبليغ والاجتماعات والقرار فإن الجدول الزمني يطول.",
            "قد توجد في المناطق الساحلية مثل غوربينار وياكوبلو مناطق منحدرة معرّضة للانزلاقات، وتنعكس دراسة التربة وتدابير المنحدرات عند الحاجة على تكلفة المشروع.",
            "حتى في المباني الحديثة نسبيًا تتفاوت فترة الرقابة على البناء وجودة التنفيذ، ويوفّر تقييم المخاطر أو تحليل الأداء قبل القرار معلومات دقيقة.",
        ],
        "extra_faq": [
            ("كيف يُتخذ القرار في مبنى مرتفع كثير المالكين في بيليك دوزو؟", "<p>يُتخذ القرار بالأغلبية المطلقة وفق نسب الحصص بحسب حصص الأرض لا عدد الأشخاص. وكلما زاد عدد المالكين زادت أهمية دقة بيانات العناوين والتبليغ، وقد نظّمت التشريعات التبليغات والمدد الخاصة بالمالكين الذين لا يشاركون في القرار.</p>"),
        ],
    },
    "beyoglu": {
        "focus": "المواقع الحضرية الأثرية والمباني الحجرية المسجلة والشوارع الضيقة",
        "summary": "يجري التحول الحضاري في بيوغلو عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم، غير أن قرارات الموقع الحضري الأثري والتسجيل ترسم حدود التطبيق في المناطق التاريخية مثل غلطة وجهانغير وطرلاباشي. ولجزء كبير من المباني الحجرية والخرسانية القديمة في المنطقة تحدد إجراءات مجلس الحماية الجدول الزمني.",
        "notes": [
            "في المواقع الحضرية الأثرية ترتبط واجهة المبنى الجديد وارتفاعه وكتلته بالمخطط التنظيمي الهادف إلى الحماية وبموافقة مجلس الحماية الإقليمي، وقد يلزم رأي المجلس حتى للمباني غير المسجلة.",
            "في المباني الحجرية والتاريخية يجب تقييم خيار التدعيم أو الترميم بدلًا من الهدم بتقرير فني، مع مراعاة توقعات المالكين.",
            "في الشوارع الضيقة والمنحدرة يتطلب وصول الآليات وتخزين المواد وحماية المباني المجاورة تخطيطًا خاصًا لموقع العمل.",
        ],
        "extra_faq": [
            ("إذا ثبت أن مبنانا الحجري التاريخي في بيوغلو خطر، فهل يجب هدمه؟", "<p>يتوقف ذلك على ما إذا كان المبنى مسجلًا. ففي المباني المسجلة يحدد مجلس الحماية الإقليمي نوع التدخل، ويبرز التدعيم أو الترميم. أما المباني غير المسجلة فيمكن هدمها وإعادة بنائها، لكن المبنى الجديد يجب أن يلتزم بشروط الموقع الحضري الأثري.</p>"),
        ],
    },
    "buyukcekmece": {
        "focus": "حوض البحيرة والمجمعات الصيفية الساحلية وتربة الساحل",
        "summary": "يبدأ التحول الحضاري في بويوك تشكمجة بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. ويُعدّ حوض مياه بحيرة بويوك تشكمجة والمجمعات الصيفية الممتدة على الساحل وتربة الشاطئ أبرز العوامل التي تحدد شروط إعادة بناء أي مبنى في المنطقة.",
        "notes": [
            "في القطع الواقعة في حوض مياه الشرب لبحيرة بويوك تشكمجة قد يُقيَّد البناء وفق أحزمة الحماية، فيجب دراسة ملاحظات المخطط ولائحة الحوض معًا.",
            "في المجمعات الصيفية القديمة في كومبورغاز وميمارسنان ومحيطهما يجب توضيح الملكية ذات الأصل التعاوني ووضع المساحات المشتركة في الطابو قبل قرار التحول.",
            "في التربة الطميية أو المردومة قرب الساحل وشاطئ البحيرة تحدد تقارير الدراسات الحاجة إلى تحسين التربة.",
        ],
        "extra_faq": [
            ("هل يمكن إدخال مجمّعنا الصيفي في بويوك تشكمجة في التحول الحضاري؟", "<p>نعم. يمكن للمباني الصيفية التي لا تُسكن طوال العام أيضًا أن تتقدم بطلب تحديد المبنى الخطر. لكن إذا ضم المجمع مباني كثيرة، فإن المساحات المشتركة والبنية التحتية وحقوق البناء تعني المجمع كله، لذا يُنصح بأن يضع المالكون إطارًا للقرار على مستوى المجمع بأكمله.</p>"),
        ],
    },
    "catalca": {
        "focus": "المباني الريفية والمنازل المنفصلة ومناطق القرى",
        "summary": "يبدأ التحول الحضاري في تشاتالجا بتحديد المبنى الخطر وفق القانون رقم 6306، وفي المباني التي لها أكثر من مالك يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تمتد على مساحات زراعية وغابية واسعة وتغلب فيها المباني المنخفضة والمنفصلة، يتم التحول غالبًا بإعادة البناء أو التدعيم على مستوى المبنى.",
        "notes": [
            "في المباني المنفصلة والمنخفضة لا تتوفر غالبًا حقوق بناء إضافية كافية لنموذج الشقق مقابل الأرض، ويكون البناء بنظام تسليم المفتاح أو التدعيم خيارين أكثر واقعية.",
            "في مناطق القرى والقطع الواقعة خارج المخطط التنظيمي تخضع شروط البناء لتشريعات مختلفة، فيجب معرفة جهة الترخيص والشروط مسبقًا.",
            "في العقارات المصنفة أراضي زراعية قد يتطلب بناء مسكن إذنًا منفصلًا، فيجب التحقق من الصفة المدونة في سند الطابو.",
        ],
        "extra_faq": [
            ("هل يمكنني تجديد منزلي المنفصل ذي المالك الواحد في تشاتالجا في إطار القانون رقم 6306؟", "<p>نعم. يمكن للمباني ذات المالك الواحد أيضًا التقدم بطلب تحديد المبنى الخطر، ولا يلزم في هذه الحالة قرار بالأغلبية. وللدعم والإعفاءات المقدمة بعد تحديد المبنى الخطر اعتمد على إعلانات الوزارة الحالية.</p>"),
        ],
    },
    "cekmekoy": {
        "focus": "حدود الغابات وحوض أومرلي والقطع المنحدرة",
        "summary": "يجري التحول الحضاري في تشكمكوي عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تحيط بها الغابات وحوض سد أومرلي وشهدت بناءً سريعًا في السنوات الأخيرة، يحدد موقع القطعة بالنسبة إلى حدود الحوض والغابة، وانحدارها، حجمَ المشروع الجديد.",
        "notes": [
            "قد تخضع القطع الواقعة ضمن أحزمة حماية حوض أومرلي لقيود على الكثافة وعدد الطوابق، فيجب تقييم ملاحظات المخطط ولائحة الحوض معًا.",
            "في القطع المجاورة لحدود الغابة يجب أيضًا التحقق من مسافات الارتداد وتشريعات الغابات.",
            "في المناطق المنحدرة في طاشدلن ومحيطها يجب إضافة تدابير الاستناد والتصريف إلى التكلفة.",
        ],
        "extra_faq": [
            ("هل يمكن إجراء التحول إذا كان مبنانا في تشكمكوي ضمن منطقة الحوض؟", "<p>نعم، لكن المبنى الجديد يُشيَّد بالكثافة التي يسمح بها حزام الحماية الذي تقع فيه القطعة. ولأن هذه الحدود قد تعني مساحة أقل من المبنى الحالي، يجب أن تجري مفاوضات التقاسم بعد معرفة الوضع التنظيمي.</p>"),
        ],
    },
    "esenler": {
        "focus": "التحول على مستوى المنطقة والنسيج الكثيف والسندات المشاعة",
        "summary": "يجري التحول الحضاري في أسنلر وفق القانون رقم 6306 إما على مستوى المبنى عبر تحديد المبنى الخطر، أو على مستوى المنطقة في المناطق المعلنة خطرة، وفي الطريقين يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وإدراج أجزاء واسعة من المنطقة في التحول على مستوى المنطقة في الماضي يحدد منذ البداية القواعد التي ستسير وفقها العملية.",
        "notes": [
            "تحقّق من المديرية والبلدية مما إذا كانت قطعتك داخل منطقة معلنة خطرة، ففي المناطق الخطرة تختلف قواعد المخطط والتطبيق وأحقية الاستفادة عن التحول على مستوى المبنى.",
            "في النسيج الكثيف غير المخطط تشيع السندات المشاعة وحصص الإرث غير المقسومة، ودقة قائمة المالكين أساس عملية القرار.",
            "في الشوارع الضيقة يجب التخطيط مسبقًا للوجستيات الهدم والبناء وسلامة المباني الملاصقة.",
        ],
        "extra_faq": [
            ("ما الذي يتغير إذا كان مبناي في أسنلر داخل منطقة خطرة؟", "<p>في المناطق الخطرة يجري التحول على مستوى المنطقة كاملة وفق المخطط وأسس التطبيق التي تُعدّها الجهة الإدارية، وقد تُطبَّق خطوات وقواعد أحقية تختلف عن التحول المستقل على مستوى المبنى. ويجب أولًا معرفة الوضع الحالي للقطعة رسميًا.</p>"),
        ],
    },
    "esenyurt": {
        "focus": "البناء السريع والمجمعات كثيرة المالكين وجودة التنفيذ",
        "summary": "يبدأ التحول الحضاري في أسنيورت بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي أسنيورت، إحدى أكثر مناطق إسطنبول سكانًا، أُنتج معظم المخزون العمراني في وقت قصير، لذا تكون جودة البناء وظروف التربة أهم من عمر المبنى.",
        "notes": [
            "في المباني التي شُيّدت في وقت قصير قد تتفاوت جودة الخرسانة وتنفيذ التسليح تفاوتًا كبيرًا، ويوفّر تقييم المخاطر معلومات دقيقة حتى لمبنى يبدو جديدًا.",
            "في المجمعات متعددة المباني والوحدات المستقلة يجب التخطيط مبكرًا للتواصل مع المالكين والاجتماعات وعملية التبليغ.",
            "تختلف حقوق البناء وظروف التربة بين المباني المنخفضة في مراكز القرى القديمة والمباني المرتفعة الجديدة، فلا ينبغي اعتبار القطع المجاورة سابقة.",
        ],
        "extra_faq": [
            ("هل يمكن أن يثبت أن مبنانا في أسنيورت، الذي يُعدّ جديدًا، خطر؟", "<p>نعم. لا يستند تحديد المبنى الخطر إلى عمر المبنى، بل إلى تحليل يعتمد على عينات خرسانية تؤخذ في الموقع وكشف التسليح ومعلومات التربة. لذلك يُنصح بإجراء التقييم لدى مؤسسة مرخّصة إن وُجد أي شك، حتى لو كان المبنى حديثًا.</p>"),
        ],
    },
    "eyupsultan": {
        "focus": "النواة التاريخية وساحل القرن الذهبي ومناطق الأحواض في الشمال",
        "summary": "يجري التحول الحضاري في أيوب سلطان عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تمتد من النواة التاريخية وساحل القرن الذهبي إلى المناطق السكنية الكثيفة في علي بيه كوي، وشمالًا إلى غابات غوكتورك وكمربورغاز وأحواضها المائية، تتغير شروط البناء تغيرًا جذريًا من منطقة إلى أخرى.",
        "notes": [
            "في النسيج التاريخي حول جامع أيوب سلطان وعلى ساحل القرن الذهبي تحدد قرارات المواقع الأثرية والتسجيل كتلة المبنى الجديد وواجهته، وتلزم موافقة مجلس الحماية الإقليمي.",
            "قد توجد قيود على الكثافة في القطع القريبة من حوض سد علي بيه كوي والغابات في الشمال.",
            "في مجمعات الفلل والمباني المنخفضة في غوكتورك وكمربورغاز يُخطَّط التحول غالبًا بنظام تسليم المفتاح أو التدعيم.",
        ],
        "extra_faq": [
            ("كيف يُخطَّط التحول في مجمّع الفلل الخاص بنا في أيوب سلطان؟", "<p>في مجمعات الفلل والمباني المنخفضة تكون حقوق البناء غالبًا قريبة من المبنى الحالي، فتبقى مساحة محدودة لنموذج الشقق مقابل الأرض. لذا يجب دراسة نموذج تسليم المفتاح الذي يتحمل فيه المالكون تكلفة البناء، أو التدعيم إن سمح به تقرير فني.</p>"),
        ],
    },
    "fatih": {
        "focus": "شبه الجزيرة التاريخية والمواقع الأثرية والمباني المسجلة",
        "summary": "يجري التحول الحضاري في الفاتح عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم، غير أن تشريعات الحماية هي الحاسمة لأن المنطقة كلها تقريبًا تقع ضمن المناطق المحمية في شبه الجزيرة التاريخية. وتؤثر قرارات المواقع الحضرية والأثرية والمباني المسجلة وقيود الأفق في كل مرحلة من مراحل المبنى الجديد.",
        "notes": [
            "في المواقع الأثرية قد يجري حفر الأساسات تحت إشراف مديرية المتحف، وإذا ظهرت لقى أثرية فقد يتوقف العمل ويطول الجدول الزمني.",
            "يقيّد المخطط التنظيمي الهادف إلى الحماية ارتفاع المبنى وكتلته وفق الأفق التاريخي، ولا يمكن غالبًا تجاوز المساحة الحالية.",
            "في المباني المسجلة والحجرية يُنفَّذ التدعيم أو الترميم بمشروع معتمد من المجلس.",
        ],
        "extra_faq": [
            ("ماذا يحدث إذا ظهرت بقايا تاريخية أثناء حفر البناء في الفاتح؟", "<p>إذا عُثر على أثر ثقافي أثناء الحفر يتوقف العمل ويُبلَّغ مديرية المتحف المختصة. ويقرر مجلس الحماية الإقليمي بحسب طبيعة اللقية، وقد يلزم تعديل المشروع. ويجب مراعاة هذا الاحتمال عند إعداد الجدول الزمني والعقد في المواقع الأثرية.</p>"),
        ],
    },
    "gaziosmanpasa": {
        "focus": "المنحدرات والنمو غير المخطط والمشاريع على مستوى المنطقة",
        "summary": "يبدأ التحول الحضاري في غازي عثمان باشا بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة نمت بسرعة وبصورة غير مخططة إلى حد كبير على أراضٍ منحدرة، خضعت بعض الأحياء لمشاريع تحول على مستوى المنطقة، لذا يجب أولًا التحقق من وضع القطعة.",
        "notes": [
            "نُفّذت مشاريع تحول على مستوى المنطقة في بعض الأحياء مثل صاري غول، فاستعلم من المديرية والبلدية عما إذا كانت قطعتك داخل منطقة خطرة أو منطقة مشروع.",
            "في القطع الواقعة على المنحدرات قد تشكّل جدران الاستناد وتكاليف الحفر والتصريف جزءًا كبيرًا من ميزانية المشروع الجديد.",
            "الطوابق المضافة دون ترخيص والسندات المشاعة مسائل يجب توضيحها في مفاوضات التقاسم.",
        ],
        "extra_faq": [
            ("لماذا قد تختلف تكلفة التحول لمبنانا الواقع على منحدر في غازي عثمان باشا؟", "<p>في القطع المنحدرة قد يزيد حجم الحفر وجدران الاستناد وتدابير التصريف مقارنةً بالقطع المستوية. وتتضح هذه البنود بدراسة التربة والمشروع، ويجب مناقشة نسبة التقاسم بنموذج الشقق مقابل الأرض على أساس هذه المعلومات قبل العقد.</p>"),
        ],
    },
    "gungoren": {
        "focus": "المباني المتلاصقة والمباني التي تضم ورشًا وإخلاء المستأجرين",
        "summary": "يجري التحول الحضاري في غونغورن عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة شديدة الكثافة رغم صغر مساحتها، تُعدّ المباني المتلاصقة والمباني التي تضم ورشًا في أقبيتها وطوابقها الأرضية أكثر جوانب التحول حاجةً إلى التخطيط.",
        "notes": [
            "في المباني المتلاصقة يجب تصميم تدابير التدعيم لحماية المباني المجاورة أثناء الهدم وحفر الأساسات في مرحلة المشروع.",
            "يجب التخطيط لتبليغ مستأجري الورش والمحلات في الأقبية والطوابق الأرضية ولجدول انتقالهم قبل بدء الهدم.",
            "قد يحسّن التحول بالدمج مع القطع المجاورة كفاءة مواقف السيارات ومخططات الطوابق، لكن كل مبنى يحتاج إلى قرار مستقل من مالكيه.",
        ],
        "extra_faq": [
            ("كيف يسير التحول إذا كان في مبنانا في غونغورن مستأجرون؟", "<p>نظّم القانون رقم 6306 قواعد إنهاء علاقة الإيجار في المبنى الخطر. ويسرّع إبلاغ المستأجرين مبكرًا بجدول الهدم والتخطيط لانتقال المستأجرين التجاريين سير العملية. وللدعم المقدم للمستأجرين اعتمد على إعلانات الوزارة الحالية.</p>"),
        ],
    },
    "kagithane": {
        "focus": "تربة وادي الجدول والأحياء الواقعة على المنحدرات ومناطق الصناعة القديمة",
        "summary": "يبدأ التحول الحضاري في كاغيتهانة بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وتحدد تربة قاع وادي جدول كاغيتهانة، والأحياء السكنية القديمة التي نمت على المنحدرات على جانبيه، وقطع الصناعة القديمة التي تتحول إلى سكن، الشروطَ الفنية والتنظيمية للتحول في المنطقة.",
        "notes": [
            "في القطع الواقعة في قاع الوادي قد تتطلب التربة الطميية وارتفاع المياه الجوفية تدابير خاصة لنظام الأساسات والأقبية.",
            "في الأحياء القديمة على المنحدرات قد تجتمع القطع الضيقة والانحدار والسندات المشاعة، فيجب دراسة خيارات الدمج على مستوى البلوك.",
            "في قطع الصناعة القديمة يجب التحقق من وظيفة المخطط واحتمال تلوث التربة قبل أي مشروع سكني.",
        ],
        "extra_faq": [
            ("لماذا تهم التربة لمبنانا القريب من الجدول في كاغيتهانة؟", "<p>في المناطق القريبة من مجاري الأودية تكون التربة عادةً أكثر ليونة والمياه الجوفية أعلى. وقد يزيد ذلك تأثير الزلزال ويتطلب في المبنى الجديد تدابير مثل الخوازيق المحفورة أو تحسين التربة. والمعلومة الدقيقة تؤخذ من دراسة تربة خاصة بالقطعة.</p>"),
        ],
    },
    "pendik": {
        "focus": "قيود الارتفاع حول المطار والحوض المائي وتربة الساحل",
        "summary": "يجري التحول الحضاري في بنديك عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تمتد من الساحل إلى كورتكوي وقاينارجا، وشمالًا إلى حوض أومرلي، قد تحدد قيود الارتفاع حول مطار صبيحة كوكجن وشروط الحوض والساحل حجمَ المشروع الجديد.",
        "notes": [
            "في مناطق اقتراب الطائرات من المطار قد يُقيَّد ارتفاع المبنى لأسباب تتعلق بسلامة الطيران، فيجب التحقق من هذه القيود إضافةً إلى حقوق المخطط التنظيمي.",
            "قد توجد قيود على الكثافة في المناطق الشمالية الواقعة ضمن أحزمة حماية حوض أومرلي.",
            "في القطع القريبة من الساحل والأراضي المردومة تحدد دراسة التربة حل القبو والأساسات.",
        ],
        "extra_faq": [
            ("هل سيكون عدد الطوابق محدودًا لمبنانا القريب من المطار في بنديك؟", "<p>قد يكون كذلك. فإذا كانت قيود الارتفاع المحددة حول المطار أشد من حقوق المخطط التنظيمي، فهي التي تُطبَّق. وقد يلزم الحصول على إذن بالارتفاع أو رأي من الجهة المختصة قبل إعداد المشروع.</p>"),
        ],
    },
    "sancaktepe": {
        "focus": "منطقة حديثة، والمباني الحاصلة على شهادة تسجيل البناء، وحدود الأحواض المائية",
        "summary": "يبدأ التحول الحضاري في سنجق تبه بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تأسست عام 2008 وشهدت بناءً كثيفًا في وقت قصير، يجب تقييم المباني المشيّدة قبل المخطط التنظيمي أو المسجلة بشهادة تسجيل البناء، والمناطق القريبة من حوض أومرلي، كلٍّ على حدة.",
        "notes": [
            "تسجّل شهادة تسجيل البناء المبنى القائم ولا تمنح المبنى الجديد حقوق بناء إضافية، ويُرخَّص المشروع الجديد وفق المخطط التنظيمي الحالي.",
            "في سمندره والمناطق الشمالية قد تقيّد أحزمة حماية الأحواض الكثافة.",
            "في المناطق سريعة النمو قد تتكرر مراجعات المخطط التنظيمي، لذا يجب متابعة المخطط الحالي وتعديلات المخطط المعروضة للاعتراض.",
        ],
        "extra_faq": [
            ("إذا كان المخطط التنظيمي يتغير في سنجق تبه، فمتى نبدأ التحول؟", "<p>قد تغيّر تعديلات المخطط المعروضة أو المعتمدة حديثًا حقوق البناء في القطعة. ويمكن إجراء تحديد المبنى الخطر دون انتظار، لكن يجب أن تجري مفاوضات التقاسم والمشروع بعد أن يصبح المخطط الواجب التطبيق نهائيًا.</p>"),
        ],
    },
    "sariyer": {
        "focus": "منطقة البوسفور وحدود الغابات وأراضي 2B",
        "summary": "يجري التحول الحضاري في ساريير عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. ولأن نظام البناء يتغير كليًا بين ساحل البوسفور وغابة بلغراد والقرى الشمالية من جهة، والمناطق الكثيفة في مسلك وأيازآغا من جهة أخرى، فإن أول ما يجب تحديده هو المنطقة التي تقع فيها القطعة.",
        "notes": [
            "في مناطق ساحل البوسفور والواجهة الأمامية والخلفية يقيّد قانون البوسفور ارتفاع المبنى ومساحته، وكثيرًا ما يتعذر تجاوز الحقوق الحالية.",
            "في الأراضي المجاورة لحدود الغابة أو المصنفة 2B يُعدّ وضع الطابو والتنظيم شرطًا مسبقًا للتحول.",
            "على منحدرات البوسفور قد تزيد جدران الاستناد وتدابير الانزلاقات التكلفة زيادة ملحوظة.",
        ],
        "extra_faq": [
            ("هل يمكن أن يكون المبنى الجديد أصغر لمبنانا القريب من البوسفور في ساريير؟", "<p>نعم، يمكن. فقد تكون شروط المخطط واللوائح السارية في منطقة البوسفور أشد تقييدًا مما كانت عليه في الفترة التي بُني فيها المبنى القديم. لذلك لا ينبغي اتخاذ أي قرار بشأن التقاسم أو التمويل قبل معرفة مساحة المبنى الجديد من وثيقة الوضع التنظيمي.</p>"),
        ],
    },
    "silivri": {
        "focus": "المجمعات الصيفية وتربة الساحل والمخزون العمراني المنخفض",
        "summary": "يبدأ التحول الحضاري في سيليفري بتحديد المبنى الخطر وفق القانون رقم 6306، وفي المباني التي لها أكثر من مالك يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي سيليفري، التي تتكون من مركز المنطقة والمجمعات الصيفية الممتدة على الساحل والقرى الريفية، يغلب على المخزون العمراني الارتفاع المنخفض، ويجب دراسة ظروف التربة على ساحل مرمرة بشكل مستقل.",
        "notes": [
            "في القطع الواقعة على الساحل قد يقيّد خط الساحل وتشريعات السواحل شروط البناء.",
            "لأن حقوق البناء الإضافية محدودة في المجمعات الصيفية المنخفضة، يكون البناء بنظام تسليم المفتاح أو التدعيم غالبًا أكثر واقعية من نموذج الشقق مقابل الأرض.",
            "في التربة الطميية أو المردومة قرب الساحل تحدد دراسة التربة نظام الأساسات والتكلفة.",
        ],
        "extra_faq": [
            ("هل ينبغي أن نطلب تحديد المبنى الخطر لمنزلنا الصيفي في سيليفري؟", "<p>إن وُجدت شكوك حول جودة البناء أو أضرار الرطوبة والتآكل أو التعديلات اللاحقة، فإن التقييم يوفّر معلومات دقيقة. وإذا جاءت النتيجة سلبية يمكن للمالكين دراسة خيارات إعادة البناء أو التدعيم بحسب حجم المبنى وحقوق البناء.</p>"),
        ],
    },
    "sultanbeyli": {
        "focus": "مشكلات الطابو والملكية والنمو غير المخطط والحوض المائي",
        "summary": "يبدأ التحول الحضاري في سلطان بيلي بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة نمت بسرعة وبصورة غير مخططة إلى حد كبير، يُعدّ مدى تسجيل الملكية في سندات الطابو، والسندات المشاعة، والقرب من حوض أومرلي أهم الشروط المسبقة للتحول.",
        "notes": [
            "في القطع التي لديها وثيقة تخصيص بدلًا من سند طابو، أو سند مشاع، أو تعارض بين الاستخدام الفعلي والملكية، يجب أولًا توضيح وضع الملكية، إذ تتوقف عليه إجراءات الترخيص والطابو.",
            "في المناطق الواقعة ضمن حوض أومرلي قد تُقيَّد الكثافة وشروط البناء بقواعد الحوض.",
            "في المباني المشيّدة قبل المخطط قد يكون المخطط التنظيمي الجديد قد غيّر حدود القطع، فيجب التحقق من حصة المشاركة في التنظيم ووضع الاقتطاع.",
        ],
        "extra_faq": [
            ("هل يمكن تحويل مبنانا ذي السند المشاع في سلطان بيلي؟", "<p>نعم، ويُتخذ القرار بالأغلبية المطلقة للشركاء وفق نسب حصصهم. لكن إذا لم يتطابق الاستخدام الفعلي للقطعة مع الحصص المسجلة في الطابو، يصبح التقاسم عرضة للنزاع. لذلك فإن الخطوة الأولى هي تحديد جميع الشركاء وحصصهم من سجل الطابو الحالي.</p>"),
        ],
    },
    "sultangazi": {
        "focus": "الأحياء المنحدرة والسندات المشاعة والقرب من الحوض المائي",
        "summary": "يجري التحول الحضاري في سلطان غازي عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة تأسست عام 2008 ونمت بسرعة على أراضٍ منحدرة، تُعدّ السندات المشاعة والطوابق غير المرخّصة والقرب من الحوض والغابات في الشمال العناوين الرئيسية لتخطيط التحول.",
        "notes": [
            "في السندات المشاعة وحصص الإرث غير المقسومة يُعدّ تحديد قائمة المالكين من سجل الطابو الحالي شرطًا لصحة عملية القرار.",
            "في القطع المنحدرة قد تؤثر تكاليف الاستناد والحفر مباشرةً في نسبة التقاسم بنموذج الشقق مقابل الأرض.",
            "في القطع القريبة من حدود الحوض والغابة في الشمال يجب التحقق من قيود البناء في ملاحظات المخطط.",
        ],
        "extra_faq": [
            ("كيف تشارك شقة لم تُقسم بعد بين الورثة في القرار في سلطان غازي؟", "<p>في حصص الإرث غير المقسومة يشارك كل وارث في القرار بنسبة حصته المسجلة في الطابو. ويقلل تحديد جميع الورثة وصحة عناوين التبليغ خطر الاعتراض لاحقًا، وعند الحاجة يجب إتمام إجراءات الإرث ونقل الملكية مسبقًا.</p>"),
        ],
    },
    "sile": {
        "focus": "ساحل البحر الأسود والغابات والمباني الريفية",
        "summary": "يبدأ التحول الحضاري في شيلي بتحديد المبنى الخطر وفق القانون رقم 6306، وفي المباني التي لها أكثر من مالك يتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة منخفضة الكثافة تتكون من ساحل البحر الأسود وغابات واسعة وقرى، يتم التحول غالبًا بإعادة بناء المباني المنفصلة والمنخفضة أو تدعيمها.",
        "notes": [
            "في القطع القريبة من خط الساحل والكثبان الرملية والغابات يُقيَّد البناء بتشريعات مستقلة، فيجب معرفة صفة القطعة وقيودها مسبقًا.",
            "في مناطق القرى تختلف شروط الترخيص عن المناطق الخاضعة لمخطط تنظيمي.",
            "في المناخ الساحلي الرطب قد يكون التآكل وإجهاد المواد واضحين في المباني القديمة، فيجب أن يشمل الفحص الفني هذه الأضرار أيضًا.",
        ],
        "extra_faq": [
            ("هل يمكننا إعادة بناء منزلنا القريب من الغابة في شيلي؟", "<p>إذا كانت صفة القطعة في الطابو ووضعها التنظيمي مناسبين فإعادة البناء ممكنة، لكن القرب من حدود الغابة قد يؤثر في مسافات الارتداد وشروط البناء. ويجب الحصول على الوضع التنظيمي من البلدية قبل إعداد المشروع.</p>"),
        ],
    },
    "sisli": {
        "focus": "العمارات المسجلة والمباني المختلطة المكتبية السكنية والنسيج الكثيف",
        "summary": "يجري التحول الحضاري في شيشلي عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وتؤدي العمارات التاريخية في مناطق مثل نيشان طاشي وكورتولوش، والمباني المختلطة المكتبية السكنية حول مجيدية كوي، والأحياء القديمة الكثيفة، إلى أشكال مختلفة جدًا من التحول في المنطقة.",
        "notes": [
            "في العمارات المسجلة أو الواقعة ضمن موقع حضري أثري يتوقف نوع التدخل على موافقة مجلس الحماية الإقليمي، وقد يُطرح التدعيم مع الحفاظ على الواجهة والكتلة.",
            "في المباني التي تجمع وحدات مكتبية وسكنية تؤثر التوقعات المختلفة وعائدات الإيجار في عملية القرار، فيجب توثيق مبادئ التقاسم كتابيًا منذ البداية.",
            "في النسيج الكثيف تحدد المباني المتلاصقة والشوارع الضيقة وقيود المرور تخطيط موقع العمل.",
        ],
        "extra_faq": [
            ("التدعيم أم إعادة البناء لعمارتنا المسجلة في شيشلي؟", "<p>في المباني المسجلة يعود القرار إلى مجلس الحماية الإقليمي، ويبرز غالبًا التدعيم أو الترميم الذي يحافظ على المبنى الأصلي. أما في المباني غير المسجلة فيتم الاختيار بناءً على التقرير الفني وحقوق البناء ومقارنة التكاليف.</p>"),
        ],
    },
    "tuzla": {
        "focus": "القرب من المناطق الصناعية والأراضي الساحلية المردومة والمجمعات الجديدة",
        "summary": "يبدأ التحول الحضاري في توزلا بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. ولأن المناطق الصناعية المنظمة وأحواض بناء السفن والتربة المردومة والطميية على الساحل والمجمعات السكنية الجديدة تتجاور، فإن وظيفة القطعة في المخطط وظروف تربتها هما المدخلان الأساسيان اللذان يحددان التحول في المنطقة.",
        "notes": [
            "في القطع المجاورة للمناطق الصناعية قد تؤثر وظيفة المخطط التنظيمي ومسافات الأمان في البناء السكني، فيجب قراءة ملاحظات المخطط بعناية.",
            "في التربة المردومة والطميية على الساحل يجب تحديد الحاجة إلى تحسين التربة مبكرًا بتقرير دراسة.",
            "في المناطق سريعة النمو في أيدينلي ومحيطها يجب أيضًا التحقق من المباني الحاصلة على شهادة تسجيل البناء ومن مراجعات المخطط.",
        ],
        "extra_faq": [
            ("هل يمكن إعادة بناء مبنانا القريب من المنطقة الصناعية في توزلا للسكن؟", "<p>يمكن ذلك إذا كانت وظيفة القطعة في المخطط التنظيمي سكنية. ففي بعض القطع قد تكون الوظيفة صناعية أو تخزينية أو مختلطة، وعندها لا يمكن إنشاء مشروع سكني أو يلزم تعديل المخطط. ووثيقة الوضع التنظيمي تعطي الإجابة القاطعة عن هذا السؤال.</p>"),
        ],
    },
    "umraniye": {
        "focus": "الأحياء القديمة الكثيفة وتعديلات المخطط والانحدار",
        "summary": "يجري التحول الحضاري في عمرانية عبر تحديد المبنى الخطر وفق القانون رقم 6306 وقرار يتخذه المالكون بالأغلبية المطلقة وفق نسب حصصهم. وفي منطقة سريعة النمو تطورت فيها الأحياء السكنية القديمة الكثيفة جنبًا إلى جنب مع محاور تجارية ومكتبية جديدة، قد يكون أثر تعديلات المخطط في حقوق البناء للقطعة حاسمًا في قرار التحول.",
        "notes": [
            "قد تكون تعديلات المخطط حول الشوارع الرئيسية قد غيّرت وظيفة بعض القطع أو كثافتها، فيجب اعتماد الوضع التنظيمي الحالي أساسًا.",
            "في الأحياء القديمة قد تجتمع القطع الضيقة والطوابق غير المرخّصة والسندات المشاعة، فيجب دراسة خيارات الدمج على مستوى البلوك.",
            "في المناطق المنحدرة يجب توضيح تكاليف الاستناد والحفر قبل مناقشة نسبة التقاسم بنموذج الشقق مقابل الأرض.",
        ],
        "extra_faq": [
            ("هل التحول مع البلوكات المجاورة أكثر فائدة في عمرانية؟", "<p>قد يتيح دمج عدة قطع تخطيطًا أكثر انتظامًا ومواقف سيارات مشتركة ومخططات طوابق أكفأ. لكن مالكي كل قطعة يتخذون قرارًا مستقلًا، ويجب أن يتوافق الدمج مع المخطط التنظيمي، لذا تتطلب المشاريع المشتركة فترة تحضير أطول.</p>"),
        ],
    },
    "zeytinburnu": {
        "focus": "منطقة حماية الأسوار البرية وتربة الساحل والمخزون العمراني القديم",
        "summary": "يبدأ التحول الحضاري في زيتين بورنو بتحديد المبنى الخطر وفق القانون رقم 6306، ويتخذ المالكون القرار بالأغلبية المطلقة وفق نسب حصصهم. وفي زيتين بورنو، إحدى المناطق التي طُرح فيها التحول مبكرًا في إسطنبول، يجب تقييم المخزون العمراني القديم والكثيف وتربة الساحل ومنطقة حماية الأسوار البرية التاريخية معًا.",
        "notes": [
            "في القطع القريبة من الأسوار البرية التاريخية قد تقيّد حدود منطقة الحماية وقرارات مجلس الحماية الإقليمي ارتفاع المبنى والبناء.",
            "في التربة المردومة أو الطميية قرب الساحل تحدد دراسة التربة حل الأساسات والتكلفة.",
            "في القطع التي شهدت استخدامات صناعية أو ورشًا سابقًا يجب التحقق من الوظيفة التنظيمية واحتمال تلوث التربة قبل أي مشروع سكني.",
        ],
        "extra_faq": [
            ("هل يمكن إجراء التحول لمبنانا القريب من الأسوار في زيتين بورنو؟", "<p>نعم، لكن إذا كانت القطعة داخل منطقة حماية الأسوار أو في نطاق التأثير، فإن ارتفاع المبنى الجديد وكتلته يتحددان وفق قرارات مجلس الحماية الإقليمي والمخطط الهادف إلى الحماية. ويجب دراسة وثيقة الوضع التنظيمي وقرارات المجلس قبل إعداد المشروع.</p>"),
        ],
    },
}
# fmt: on

DISTRICT_TEXT = {"en": EN, "ar": AR}
