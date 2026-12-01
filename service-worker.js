const CACHE_NAME = "car-nappy-v642r3";
const OFFLINE_URL = "./offline.html";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./splash.html",
  "./offline.html",
  "./login.html",
  "./factory_home.html",
  "./dealer_home.html",
  "./user_home.html",
  "./maintenance_input.html",
  "./factory_input.html",
  "./dealer_input.html",
  "./car_add.html",
  "./vehicle_info.html",
  "./history.html",
  "./daily_history.html",
  "./inspection_biz.html",
  "./inspection_user.html",
  "./user_inspection_history.html",
  "./vehicles.html",
  "./factory_edit_list.html",
  "./factory_history.html",
  "./user_history.html",
  "./rental_fleet.html",
  "./rental-fleet.v61.js",
  "./rental-fleet.css",
  "./fleet_check_sheet.html",
  "./fleet-check-sheet.js",
  "./fleet-check-sheet.css",
  "./fleet-check-sheet-pdf.js",
  "./vendor/pdf-lib.min.js",
  "./car-add-date.js",
  "./common.css",
  "./app.js",
  "./theme.js",
  "./ring-media-import.js",
  "./gemini-ocr.js",
  "./gemini-invoice-ocr.js",
  "./ring-media-import.js?v=20261114-v39",
  "./gemini-invoice-ocr.js?v=20261114-v39",
  "./vendor/pdfjs/pdf.min.mjs",
  "./vendor/pdfjs/pdf.worker.min.mjs",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./owner-platform.js",
  "./owner-platform-ui.js",
  "./vendor/qr/qrcode.js",
  "./admin_dashboard.html",
  "./biz_register.html",
  "./change_password.html",
  "./contact.html",
  "./daily_history_detail.html",
  "./dealer_admin.html",
  "./dealer_info.html",
  "./demo_preview.html",
  "./detail.html",
  "./factory_admin.html",
  "./factory_detail.html",
  "./factory_edit_detail.html",
  "./factory_info.html",
  "./factory_inspection.html",
  "./factory_search.html",
  "./faq.html",
  "./forgot_password.html",
  "./history_visibility_settings.html",
  "./history_detail.html",
  "./manual.html",
  "./privacy.html",
  "./qr_scan.html",
  "./register.html",
  "./reset_password.html",
  "./terms.html",
  "./tokushoho.html",
  "./user_detail.html",
  "./user_fav_shops.html",
  "./user_fav_shop_edit.html",
  "./user_inspection.html",
  "./user_line_callback.html",
  "./user_login.html",
  "./user_mypage.html",
  "./user_past_vehicles.html",
  "./user_sub_invite_accept.html",
  "./vehicle_detail.html",
  "./staff_admin.js",
  "./vin-search.js",
  "./account_withdraw.html",
  "./user_detail.htm",
  "./common.css?v=20261201-v642r3",
  "./app.js?v=20261201-v642r3",
  "./owner-platform.js?v=20261201-v642r3",
  "./vendor/qr/qrcode.js?v=20261201-v642r3",
  "./owner-platform-ui.js?v=20261201-v642r3",
  "./gemini-ocr.js?v=20261201-v642r3",
  "./staff_admin.js?v=20261201-v642r3",
  "./vin-search.js?v=20261201-v642r3",
  "./fleet-check-sheet.css?v=20261201-v642r3",
  "./fleet-check-sheet.js?v=20261201-v642r3",
  "./fleet-check-sheet-pdf.js?v=20261201-v642r3",
  "./rental-fleet.css?v=20261201-v642r3",
  "./rental-fleet.v61.js?v=20261201-v642r3"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./admin_dashboard.html": [
    "9e0d259c6958b659248d25cd1db3fb15593a3dda40986e77fc4f7e66eb256db8",
    "57756a3faa7be3aa05b633110aa0a76558a2cf956b0f6d444ebbe7ce2998d3cc"
  ],
  "./app.js": [
    "ab169709fd800da619f50f1447a3a48dba246a897d891b37369fb403132e40d2",
    "9d8f7b319fce0fbf873901a6029f7978c0b2cccb2d516a48be3b0a60912960a8"
  ],
  "./biz_register.html": [
    "ffe6649e5191e5989bbff99f780273013b23f4da8befad4f9d058005fb32033d",
    "38a40cf33e5982f28057ae6b87075c0b1fd35677a4e83e3215458816c5315cea"
  ],
  "./car_add.html": [
    "19941ea8073479039379bda2c5a094efde9814fbc533da0ef97814db9ea64779",
    "986c333cec265e829a9a79a762a8f549e6dc901148b5375dfb1daa75168b59c1"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "6dd64607ed2add2d4c5fce065b4b0e0109ef7d099a8ea45311b85947203bba32",
    "8b39288d553d1d00fecddc47157df3b03d4701aea7e76032c583e4e0d75e5db9"
  ],
  "./common.css": [
    "1ad2002dcc3fb8e4342cff45936267b9538f30cc659e0fd90f340740ff8e2351",
    "24c2ad08c00c26c7ca425f7771599a917aeaa826dc2ba3a6198fd87e31b10d85"
  ],
  "./contact.html": [
    "ab7458f74f53ebd9b828fe9b750bc9b0039a33703d84eca0f9f6021899ac1639",
    "a06d623d40f095f33ec77e3dd3f512755cebe409cd7cdddb5ecb3311d16f17f1"
  ],
  "./daily_history.html": [
    "3ff28e4db995412378453135e9be5b6c1893c91ae198c15691aad5a631308ca2",
    "3fef5550cb15eafcaaa15b61cd9b06525480447952344551470c03d7ffc320b4"
  ],
  "./daily_history_detail.html": [
    "6f18d2f80bef58145e15760f2e2d41888e91a80f4389a21067184164cff2dab0",
    "b6df42e1bac83e8813227118e1f48933c0f82a1939cfb0f873eafdfb9142133d"
  ],
  "./dealer_admin.html": [
    "230edabbe4952219a7b9926abf3176e3801d7f3ab70b5a683bc6663a1f27a0e7",
    "ffa2cbb734c3af67e5fe62710c67057b32f6fa3890c4c088c5e55c8211632253"
  ],
  "./dealer_home.html": [
    "64b60cb80f1214a44e8c12e87eafcf9bf5928397be8b3aebbb7448d16d7b092b",
    "163be5df8a7e50c313c6ea94b0c26e25fccb3654c799fdf80385c5025e8e3829"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "712fb19ce8440c8cb5f3c18d9e2289ef893ca052d2561c7504c94f4c1925dd92",
    "8d129a4fe17f720afb03ffae79ca4681c281fe1af640c2e1fe1c9eba74c358fd"
  ],
  "./demo_preview.html": [
    "f2b1d17296a8cfac9c180e0ae73a340d0027175a6532c8157f76204a774ef76f",
    "b02a65dd875c97fe6b08aeeb37a257d405466491bde3a5b94a40b665df3962e2"
  ],
  "./detail.html": [
    "1afa8741cc85b6a92e78363a869709b59c84efddb1fbec32e840ebef52fe38c4",
    "458a5c7f45d1d769079b678a11e1240b82c84ff4c138a63954c8f32b530edb36"
  ],
  "./factory_admin.html": [
    "02367902a2fe9d6324236d7208145bbf45e82bd3ee60dbf4528aa3d46e74d18b",
    "7983b0ec5dd53408e6f347e8d44111ad3eb296c85fed38c0aec67b410728b339"
  ],
  "./factory_detail.html": [
    "475b1988b6c9c7585b21c079aebb5893dc0d8ec157b7567503c3040636d52da1",
    "1c27fcfad713e7d11b69fc94f6d8f9aba39fa37fa8efcaaba356207801766099"
  ],
  "./factory_edit_detail.html": [
    "652b0bd8d97bce19a005dfade6d1d8d61670c28a190b92df6842115595b4d28a",
    "239849aaec5258414c0eee89b76ea9da56c72682c9666edbb668c5e67202b742"
  ],
  "./factory_edit_list.html": [
    "70ce9afe2f1fa059e87457d2f7502aa4962f85f6eea2be671d8de079a129a640",
    "546ca5872b49d76194bad8c2326c984d8ce2649e38869988188ca268dfb18b49"
  ],
  "./factory_history.html": [
    "d201dce6a4fd18bbe92343e7bea4d135d920633ed2750641788b23db52c1c21a",
    "b508ec1bdd5cd071638afaf70b6a254457ff09a120c9f038ecf4f8dec3ad7ffb"
  ],
  "./factory_home.html": [
    "9f85a6d59b591d47c48fe8eea18344e763f77349dba2e3e86eef854261ff0e63",
    "d7e6edcde6a33006930d484a3ac60c5332d0ef6642a9e9c845f701d9cb2541fe"
  ],
  "./factory_info.html": [
    "f78d1b24b6b1472a9deb3a5401c46c7a7217888419747759ca941ef7884e2b50",
    "cdf3db8aba57dd874630169c413173e072a83d00c6204426af22f0d918b94ef4"
  ],
  "./factory_input.html": [
    "199f792e03ee746dc90c58cd4fe2db504912357fb9ba51f0ae818dbb71691169",
    "1293094fe8dab531cc69c9ee8af105e55b07672e72d8e18b00efe82394e6d4d4"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "19b93b6f809c5d917c7d27ede2a61272e11442eae7afbffeaafa42839adc7546",
    "1af2d78c2c707b6ab8e4eb5479773deb5ad2322a471e8a7c461b1a75c43d6ea4"
  ],
  "./faq.html": [
    "4a7ab4fe1517527d78faa8da11315668624e6507f5879fa899e5d66c5d3832f3",
    "fc58e3e780fb84e368f6c99b2c800376963c09aebf3d1b4415497b6f08464a08"
  ],
  "./fleet_check_sheet.html": [
    "9e917734803dd12d8a57fbcaa5fea73210cf7ef2e4c2289151761abec683064a",
    "46786b96953c2aadabe2424807483ce7653752745c7fb995058977e274e88d31"
  ],
  "./fleet-check-sheet.css": [
    "2949529d5139af1eaf96e233b6b37aca030134b48598045ec54f078fb0a03f5c",
    "bb78956fa062dd763693534c4bece1c4625cd5cd4a4596366632bfcb8f216cc0"
  ],
  "./fleet-check-sheet.js": [
    "c56233eb0643972da7fce628a6661d0d25d8e37889206e4ae249400eb89da14e",
    "8065ae330fbefbb4060175650fa6945ead0597c3c8d8d5f928c04de5fa173493"
  ],
  "./fleet-check-sheet-pdf.js": [
    "e69861c25682712c47fdf743d027fa1a8ee98f9fddbf5b86bd5e087c4dffa88e",
    "3a14b1a58ecec3d0cd78bf27d5f4dce76c45b2716e4cc4595090e23c46edc236"
  ],
  "./forgot_password.html": [
    "845426bc05eddbf8c073a12dddd8f03ba82e749cfafbbaa095d57e4864f649e9",
    "54a652a5fb06f1d468e30580dad2909dca389ac530afb6e348f89a96d3078b0d"
  ],
  "./gemini-invoice-ocr.js": [
    "96b4d24691a84ffd58046fbf7270e0107cfd4eb27debb9a0f33c9f98f32b03d7",
    "6cc98c30bea1ee53e9d437de91aa8688e841fa124aff999d8b390425759b58e5"
  ],
  "./gemini-ocr.js": [
    "bdf43f4fd276473dc69b106a7da67103167b4c315ff21317e906574a109cb113",
    "9ffd58d7d2dc31140cf93f26285c1af64f6f3ddc9f7c4b4bd9b07217f765e776"
  ],
  "./history.html": [
    "6c6820df71795dc37de04607aedfee000c4d5b0f3a27856d5bad3e126527c8a2",
    "a82a71ce48f4878440989b526bb250873ed42532b1a6b520d3629502259fe1f7"
  ],
  "./history_detail.html": [
    "ea289575d4896003675a7ce19178de76469f8620b601e25bcad32f08ed1ffd83",
    "f0e1f6222232962c5e5a9c09aa4bf368df0d04ea828a919678ff29bddadb045a"
  ],
  "./history_visibility_settings.html": [
    "5515a978773dbbdf19b3051c03ee0601438a56c705b178037aedfc853adca419",
    "3e4434ed7e50b3d7fbd510d2db0becb39ebed0572d08b0bd7ac1803bd42b556b"
  ],
  "./index.html": [
    "0770395d5dee0d2cdb2379f9e30cb2e569c59a261857375a5f8c388f060ff679",
    "1106c107c7df97d4749e7edc787628f5c0858c35ca3ff68bd2a6ef04c7ce615d"
  ],
  "./inspection_biz.html": [
    "c4979ec01d51a6eb8266a5ca058c76969dd7e1c38ed921efc7e2b91ac01238b8",
    "1e66d670fbb607cbf21546c9adf1e5ded420699687a002112f9e4b9a52adcfe2"
  ],
  "./inspection_user.html": [
    "245e93c456c051dc822f25dc18a93cd51bb7aa88a28f62d6fc2f47c341a53dc0",
    "e0d0d97eb526d3aaf95f89d1147161ed12e8062302ae86dcb322eb55eeca1202"
  ],
  "./login.html": [
    "28b021dbc25711339e2baa862a3577b3c7b916bfbba43efa3f6c4f0914711d61",
    "3eb3280a4ba6859b4b5a2099b561ab2af17f94579fc1c32f0536a8bc9232936a"
  ],
  "./maintenance_input.html": [
    "2ba2c75f3305890c321a2c29c4f82832c8f6aae1e8a92143ef560ea9739b4c47",
    "1fafa2bc54e640b1f12205fd89e2fe4a617af785d58c7fe6debce11f15db84fb"
  ],
  "./manual.html": [
    "6645e96abe6a9bbfc1328148eabec9f314ded13a51d7ca5aaf10be6e49356630",
    "6db328d3679317507f328b791d71e57e915c5612df9815988262753bdebe82ea"
  ],
  "./offline.html": [
    "1c7dc388296fd0997413e5c3b88e6a2feed60f5b16db3c01503861c138ebb8a8",
    "7eb85814a469f683c695b3a4a2a0f92191a7b7da5318f96164f7caee38d57b75"
  ],
  "./owner-platform.js": [
    "f4d3316cdfe72ea0ed6e753ad74f758eea10a2e4afdde81f48a5cff96fecbd29",
    "99c6f191bbcad58bb0a804960f988174d577f5e9a9bfb7b4407e04dc52ea5979"
  ],
  "./owner-platform-ui.js": [
    "0721f47e1b3b72f416719ece63096e9f8ab9250218cfdc6401ee7edbf749c945",
    "62c0a1ea822dae5e5360b961300018171d217158b532abb1b8feab06f8b48119"
  ],
  "./privacy.html": [
    "0cb383dd1c77b13e393ff0d5508544707301a55fbddac8a060741abc5088ae68",
    "501a192f368f2c7f677be08795bb984d5b219b3dd132b33e08ed20fb671decf0"
  ],
  "./qr_scan.html": [
    "7a369259164ce03293eae2ffb8736c0675179a2756af82fb8a0d3f8cb3ee3adb",
    "fbcc2ecfe116647aa03369386b2438caba408bcde2f952ce8b719f154c5cf6e8"
  ],
  "./register.html": [
    "6bacf56f2e092b28f736fd8188ec007c8a850ff3e953a0927b015875f3d4c327",
    "0e50203ae6b948898a1a4ad5aa59780d8dce9aabf9608f0090576f2a7d7cf371"
  ],
  "./rental_fleet.html": [
    "65d58974e8206a9009b01c8ee5b8ac7281ec72ad3220aed51fd2609caf80e9e1",
    "a3644336ec97c4019de5122231f02f3318e4db9290d201016161ae320478b8fe"
  ],
  "./rental-fleet.css": [
    "f20b34d7f3046ebc73d2af642d336cd86cf55ce725cb6539d479a5a55cf5d947",
    "f36f85c4f185255bec313c985c6e4e1481d5f655fa42070c92796993f3581019"
  ],
  "./rental-fleet.js": [
    "228ed6b594838daf829a7025b28b08d6b838af5c6dc7391d77616323e95c06fc",
    "e72b7a92a4f0e901408e2c8cc61aa539f4eaa4dd75b4dafbacd0dedd04488885"
  ],
  "./rental-fleet.v61.js": [
    "d320fe422bb31f9f4aebe570822833ec48716eeed95da6ca00af457609151166",
    "8c9f9a8c635a67264f141877a538fc04e919820aee2cb2efb67662908f4acf4c"
  ],
  "./reset_password.html": [
    "13106b7c4b5939b1177a005a7dfc094e9cd765ded18a267a487762d1d56ad417",
    "df01f30454a8b1479755d1b1f5a54462e910df095c56160f95dc8e585e2d7dfc"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./splash.html": [
    "c34ad70ad287af91cf6e50f687f829bff64d63a0bde369a3af7d99216605b6e7",
    "3b2d56aad75fffcfd94bdcade7b04af4a7e3ce3a76e78aac64b0c4269fee83e1"
  ],
  "./staff_admin.js": [
    "050735c31339e28d0e2da85fbc5be1f155785453c1dd04a176c2d960f0c7fcc3",
    "d2a67581dbdbb291e68e0bc6581941c95b666c84863097c9b449c9324ea4bd80"
  ],
  "./terms.html": [
    "1b4ccac033114596bab434a3ce786a78eda416d2afacdd4f001d3a05ba904554",
    "961b6a878b23aed0909b77de91045c5c7bdb1f9ef0916f77104394b2adfbd6a4"
  ],
  "./theme.js": [
    "82e4179bd9d4dd92ecbe26acfb589a5d9f48d9c9d93a4a1842bff0c6843cdd01",
    "bbdd7054d8272c9b9f726f96cce97058b55f77549fe00c763d43b80977d12920"
  ],
  "./tokushoho.html": [
    "6edd4fc2720fa45bbd477618dfd86ea42f050580430edeea5de8dc930ba4bb7d",
    "ac8a877934c0c4bed4a1522172cecefab878dfb8a8b94489c0585f32ee3898e2"
  ],
  "./user_detail.html": [
    "4c1850b19eacae637119d1c2b028e5c41a9b513ef11a4aaebb25e03cc7e43036",
    "bc7d59c0ed749e336009770b37ab756d1f1aad3507d2c4f52e01504021b60106"
  ],
  "./user_fav_shop_edit.html": [
    "aae3dd96564982e65cd335a5099b7c4c759aa381e4e0c8551c6b7cc37c5b5d63",
    "74d2d7e3ca421ec77a0ffaf3418cf2006a8094aa61819d68c1c800fc5dac9736"
  ],
  "./user_fav_shops.html": [
    "798affab741cd8e679d33a63b223e2f96358434f20f69e36e7665060d21b7fd9",
    "9c2a81970c62653a620899385ea91c7a2cd9f43f1eb724aa4d1daec5fe19d76c"
  ],
  "./user_history.html": [
    "cbfccdffd92661fee426280d4905f991dcf6aa378174afc96d569b75251b8f9d",
    "df6ad0eedc3cdb3941995c7238d35ce847b348dfe8cd763763cb8ea7966ae32e"
  ],
  "./user_home.html": [
    "41de7e943ddc6d9b47d6e15b1c3968b7b53d3d80fd4e04be91a26f9b00d5fb7a",
    "19dc4148c9c6c50d770f6573b9610deb64a01f4eb0f52122f54fcb6c247e65b2"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "736220cba1d4b556521b6c2d9181f5e0f3e74543a9deac429e571bf4575d5459",
    "f9e7a74602b72b4638eeff362cebe8db10a5e99a734605b5d8e9f63f00385335"
  ],
  "./user_line_callback.html": [
    "d4097d3e9209455477be6ac25501bfdafec82bbb5d08bc777e91f746ed0b41a2",
    "85f8e7bb93f9e50c526ea06ed8ecbe7de6ea9877421935ce40ae21746e101f91"
  ],
  "./user_login.html": [
    "565126a078a1dc55723eba50c097af2159f2af2e35351d7269a8ca4624f26013",
    "4da05a5938a61de9021337f35748e2d9f14747dcd35decaec752494f437d0104"
  ],
  "./user_mypage.html": [
    "ad1b9bc542cfde0bb022e408748165bf24162467570c4ed48bfbc27338a00cc4",
    "7db792c812b01d6b291a546735b417cb5fa73d89b2ba4e46ae482c38b9daef49"
  ],
  "./user_past_vehicles.html": [
    "2d85bb927b027a08a73680d077111918454d7111a6288f382be805aa5ad90538",
    "95faa7bc92147006391ff50f47605137d40836fc593404dd41e82810295b8977"
  ],
  "./user_sub_invite_accept.html": [
    "93ab2f57b9049049f6368191bd83f554348f679615739417873025ee70092ea1",
    "b74d34c9dee6fed1f0cb5c42a410bed7737dc9d24bd5c121468ca1ac48034e66"
  ],
  "./vehicle_detail.html": [
    "088fca5e42729107afef7aad121d7685557ec80355404f7124cbb4226093cdc5",
    "97707b699acaecdf398b6ae75b48889ddacf1923ff5137107d9c7903de908c8f"
  ],
  "./vehicle_info.html": [
    "a797628aa5367e67fd1eb9fc88aa3733e96236910ed1c2c19b9b949297035d06",
    "da139aac2aa37e179437cf61800468c79d50dbdf4cbf7aa27ac844260ccffa11"
  ],
  "./vehicles.html": [
    "2e8c26898f270077942c345602ac1d347de2192f26d2516c9b00c6b6c197deb7",
    "95f9d9f5b42eb82ba8f8d0173b4a8b5b427befc1c7fd0ff293a36a4ff4e2d018"
  ],
  "./vendor/pdfjs/pdf.min.mjs": [
    "410b149eae133506e6c3f2764e95d5d444fa706bbc450d6e63060ea7605c707d",
    "11c8ed9baf31ed90572cffefecf09fca3f6a6a4e17eb5b5fc12a0b4d964a8376"
  ],
  "./vendor/pdfjs/pdf.worker.min.mjs": [
    "094d2c8f779f6bc19d81bca80711748a63b4a95ffa79a5b67f9fcc6cd8c85e3b",
    "b6bc13c22ccd75825e883c049607e658f9a8c21815d167e5c5dca7f1eeb38f50"
  ],
  "./vendor/pdf-lib.min.js": [
    "0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f",
    "e407401e1d27c95af336de6c0583ec048b7decf4b9c3d60f14de0f7b5b0e4ecc"
  ],
  "./vendor/qr/qrcode.js": [
    "18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780",
    "4b6133cbb5a13ecdc26cfa897d0daf7bb9b08232032cdd381e82f2baf3653b5f"
  ],
  "./vin-search.js": [
    "9080f6763a29c15f3dcc102df07b185b074babfbbba180348a6bab14b75c8c05",
    "2818fc73715585324cca43bda8dec6745a962b4200ce57115a08ecb2a13a1d71"
  ],
  "./account_withdraw.html": [
    "1f07dbde481178b6c627d92a6848dbf6ac9dc59a6e96eb897aeb0e4e95fbeba5",
    "b21da467ee1df521ea4f21d37d1661138647873193062dd5acd864f29e751668"
  ],
  "./user_detail.htm": [
    "be410309019003bb0f60f63af6dd9ae5ecb5f926dda94fd4fd35ed36a8188a43",
    "6fe9889c83c512e0ddf6ab71cc0c22abf2340428ba77d519d7142ed8f9189dd8"
  ]
};
const PRECACHE_KEYS = PRECACHE_URLS.map(url => new URL(url, self.location.href).href);

async function fetchWithTimeout(req, ms) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      fetch(req, { signal: controller.signal }),
      new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('TIMEOUT')); }, ms || 8000);
      })
    ]);
  } finally { clearTimeout(timer); }
}

async function verifyReleaseResponse(url, response) {
  if (!response || !response.ok || response.type === 'opaque') throw new Error('PRECACHE_FAILED: ' + url);
  const key = './' + (new URL(url, self.location.href).pathname.slice(new URL('./', self.location.href).pathname.length) || 'index.html');
  const expected = RELEASE_SHA256[key];
  if (expected) {
    const bytes = await response.clone().arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const actual = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    if (!(Array.isArray(expected) ? expected.includes(actual) : actual === expected)) throw new Error('RELEASE_MISMATCH: ' + key);
  }
}

async function verifyPrecache(cache) {
  for (const url of PRECACHE_URLS) await verifyReleaseResponse(url, await cache.match(url));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      for (const url of PRECACHE_URLS) {
        // Reload bypasses HTTP max-age. Bound body reading/cache.put too (not just response headers).
        const controller = new AbortController();
        let timer;
        try {
          await Promise.race([
            (async () => {
              const response = await fetch(new Request(url, { cache: 'reload', signal: controller.signal }));
              await verifyReleaseResponse(url, response);
              if (controller.signal.aborted) throw new Error('TIMEOUT');
              await cache.put(url, response);
            })(),
            new Promise((_, reject) => {
              timer = setTimeout(() => { controller.abort(); reject(new Error('PRECACHE_TIMEOUT: ' + url)); }, 15000);
            })
          ]);
        } finally { clearTimeout(timer); }
      }
      await verifyPrecache(cache);
      // Never replace a working worker until its replacement is complete.
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error; // rejecting install keeps the current worker + cache alive
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await verifyPrecache(await caches.open(CACHE_NAME));
    const names = await caches.keys();
    await Promise.all(names.filter(name => /^car-nappy-v/.test(name) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Precached release files are immutable. Background refresh of individual shell files
  // would combine a new HTML with old JS/CSS while another worker is still installing.
  let releaseKey = PRECACHE_KEYS.includes(url.href) ? url.href : null;
  if (!releaseKey && req.mode === 'navigate') {
    const pageKey = new URL(url.pathname, url.origin).href;
    if (PRECACHE_KEYS.includes(pageKey)) releaseKey = pageKey;
  }
  if (releaseKey) {
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(releaseKey);
      if (cached) return cached;
      // Cache eviction: only refill from matching release content, never from an older bundle.
      try {
        const response = await fetchWithTimeout(new Request(releaseKey, { cache: 'reload' }));
        await verifyReleaseResponse(releaseKey, response);
        await cache.put(releaseKey, response.clone());
        return response;
      } catch (_) {
        if (req.mode === 'navigate') return (await cache.match(OFFLINE_URL)) || Response.error();
        return Response.error();
      }
    }));
    return;
  }
  // Only this pinned PDF.js pair may share queryless precache entries.
  // A different version or unrelated query must never use these entries.
  const pdfBase = new URL('./vendor/pdfjs/', self.location.href);
  const pdfCanonical = url.origin === pdfBase.origin &&
    (url.pathname === pdfBase.pathname + 'pdf.min.mjs' || url.pathname === pdfBase.pathname + 'pdf.worker.min.mjs') &&
    url.searchParams.get('v') === '4.2.67' &&
    Array.from(url.searchParams.keys()).every(k => k === 'v' || k === 'ringtry');
  if (pdfCanonical) {
    const key = new URL(url.pathname, url.origin).href;
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(key);
      if (cached) return cached;
      const res = await fetch(req);
      if (res && res.ok) await cache.put(key, res.clone());
      return res;
    }));
    return;
  }
  const isAppShell = url.origin === self.location.origin &&
    /\.(html|js|mjs|css|json)$/.test(url.pathname);

  if (isAppShell) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var networkUpdate = fetchWithTimeout(req, req.mode === "navigate" ? 5000 : 8000)
            .then(function (res) {
              if (res && res.ok) {
                return cache.put(req, res.clone()).then(function () { return res; });
              }
              return res;
            })
            .catch(function () { return null; });

          if (cached) {
            // iOS Safari terminates the worker after respondWith unless the refresh is kept alive.
            event.waitUntil(networkUpdate);
            return cached;
          }

          return networkUpdate.then(function (res) {
            if (res) return res;
            if (req.mode === "navigate") {
              return cache.match(OFFLINE_URL);
            }
            throw new Error("offline");
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) { return cached || fetch(req); })
  );
});
