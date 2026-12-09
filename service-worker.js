const CACHE_NAME = "car-nappy-v68r9-preview-fix5";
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
  "./common.css?v=20261209-v68r9-preview-fix5",
  "./app.js?v=20261209-v68r9-preview-fix5",
  "./owner-platform.js?v=20261209-v68r9-preview-fix5",
  "./vendor/qr/qrcode.js?v=20261209-v68r9-preview-fix5",
  "./owner-platform-ui.js?v=20261209-v68r9-preview-fix5",
  "./gemini-ocr.js?v=20261209-v68r9-preview-fix5",
  "./staff_admin.js?v=20261209-v68r9-preview-fix5",
  "./vin-search.js?v=20261209-v68r9-preview-fix5",
  "./fleet-check-sheet.css?v=20261209-v68r9-preview-fix5",
  "./fleet-check-sheet.js?v=20261209-v68r9-preview-fix5",
  "./fleet-check-sheet-pdf.js?v=20261209-v68r9-preview-fix5",
  "./rental-fleet.css?v=20261209-v68r9-preview-fix5",
  "./rental-fleet.v61.js?v=20261209-v68r9-preview-fix5",
  "./theme.js?v=20261209-v68r9-preview-fix5",
  "./ring-vehicle-sync.js?v=20261209-v68r9-preview-fix5"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./admin_dashboard.html": [
    "d5258dc276b8d6150da53ac81a1b1894d3238d069af5e7338c52945da41e4e0e",
    "684cf25eac624ae40350f8744449aca1b642c8bf43c3e61225f12c7b64a81b9b"
  ],
  "./app.js": [
    "42158b0393e2d32b9a0dffcf676aa87a4dba64ce60653b491861e9457a64f506",
    "00f34833ed5921e8cf79d85f22bc5de81750b1c89862b485978139b283a7599b"
  ],
  "./biz_register.html": [
    "de43b4cc35d8b3342615f04820df0f3edeea6d6b0d6c29891a8665fc5f70e46b",
    "562e3b6ac690cb0a682e6953e528d1b8393b0b2f1123d2d81bd33ca663caa272"
  ],
  "./car_add.html": [
    "8dbc709e9a2a6adc5f40d5313343c712cb9a84a51f31bb9dff309d0838a16117",
    "f732d6a71eb37bb339341196a6a1369828afe1eff3945fe8d8d8fc6151a0375d"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "1722f542efd5096141c998a7fd0f16fe04ff16f77355996ab926484deb5fed93",
    "59d9bbe074a03aca3006b5ddd067e9ef08106f7cc62bd12ca9bd6a86ec45e237"
  ],
  "./common.css": [
    "5e69cb40f769b5304ca740f17297eec2f1a411728201f772ebde1cfb19a77cfa",
    "999a85b571f8d2231945f91f695d2ad7a650ce22760d4a20eeb532fd707fa01b"
  ],
  "./contact.html": [
    "05de630999dcb1b2ea1dbb9e8ef38ce64284c250dcf962484971bd4214891747",
    "04673b03600a0cb86b8614c1c3e30ecdc65140d0e660f9659a7edb704cc148e6"
  ],
  "./daily_history.html": [
    "349165963da110299ac8500d900015de55862e6e2be2c963269d8c638f8c5d1d",
    "3423361756f0248d0eb23b9894d24171764c2e9a00f22f3b300eded1657c0afb"
  ],
  "./daily_history_detail.html": [
    "c3b1c888f286722e1ca141363001cc8635336fcd42b19f0d7f518dbc9c270692",
    "e0f7d1c088750de16d4094c4098923b27b4285f9939a3689c8a4d004336d8aba"
  ],
  "./dealer_admin.html": [
    "87fceaf625e241973deef6e767d8b82810b695c73bca49faaabfa79dd39539db",
    "e8d6f18751a80796052c7c34606c7af140ca0f198f732910a57d0b89a0a41837"
  ],
  "./dealer_home.html": [
    "d3be3c7064b5573ce27681d071a88e5bcd3a46cb11fca729368cfb6a8e8372d8",
    "53ab509654479a5d2ab1f08971b29ad5497ee0f31eb48b78ba8473dd56a1ef72"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "2de9e81f2dadf26c4b8b5c2fa86bffee584334a8af537e130ff716cfb41be9f3",
    "e120faae3b97d91d4ecdaf9c0903ec9a782547123c005747660b846ca3062074"
  ],
  "./demo_preview.html": [
    "184cbcfca84ea513d40457801fdc7ff9fbb1a9b886c0da660257b46c77e2b519",
    "4296ded9a39148f67e813fe5dbd50ad2ed9e9c1c3dacabc195e0e15ba7b7aeea"
  ],
  "./detail.html": [
    "faf5fab1bbc579dc1339bd95652359916151776f7b5357e62688e7d7e90940b5",
    "2345c148a81f578ba9a801040a207425a4daea34881a5821ec575462914415a1"
  ],
  "./factory_admin.html": [
    "9c83c52a76df13ec2c297cca90c7519f851aec755dd7b71642bb84fc92e7a1ce",
    "12d5b7581fe7459212c7799464c6c23eb55406fe402aa5dbff87cb45abbdc68b"
  ],
  "./factory_detail.html": [
    "345ac89e91fcaf4f0ea66b527a99a2f3689e16c3e228e0a9a43ac5f67f75e3f4",
    "c99429d4126a5520982c940600bf355c940bfcb8705d45c74d964c09ece7a0ac"
  ],
  "./factory_edit_detail.html": [
    "31b5b3a6b96eecc933d7f562e24b3f42978e2d36bc6d14f3a6290df7727f5f1e",
    "4452abaed8a4f7958e932f2a7eaf29966882cdedd84e1d67c1f4f692f7812188"
  ],
  "./factory_edit_list.html": [
    "f0766a913faa5be480d87f7d6be619e5f6a81b5affb50ad0481d07dcae8b0291",
    "a8d770d960441208cf41429baa6bbadea23d1c902b1331fed72dc39cd173a35a"
  ],
  "./factory_history.html": [
    "864254ac357f42ee5ec84811294600d62094c37c9eaefbcbe2cfb60fde993aae",
    "789901e18e62bb2e8c5195574f6f40d9d393f979423a54447e742cea2764a1c0"
  ],
  "./factory_home.html": [
    "edc7177589d0bb0e7b5314ab592b91cc2be2f78fc73b9e8f15c693c11d0c63b9",
    "df5e2b6861b396c43cce6fbc22df3bccbebcba62fe9bdfb407e12a777c300ec8"
  ],
  "./factory_info.html": [
    "d2eec7c245f9938bd3267f336d8632da9da9bb96316df94e01aa408719d30cc0",
    "8df82cae2df4af8b79ca6a29a4bf7bfdaeb4b630e927c348623d260e4eee936e"
  ],
  "./factory_input.html": [
    "3ad560e0087c49fdc83c7879790c2f9fba462ed1feca168ad729c8c91e569473",
    "3c0135ed5ebbcdfb5404b453ac5ddafe7a16fd13ec182447963801545b2fdd9c"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "18a725403459887411188a7ec957b41c795b862aaf0d33d07a008fc7a87eee9d",
    "511f8d12f1774e6bbb6e47edf8b2f9dfbf50b352b97fa9746c8aa2ec781f20b8"
  ],
  "./faq.html": [
    "d0e54b438308a2c3e68ab509b79d9d55278d0d0a1fa2e2536d785c3c7d4f22f1",
    "7b002c59d117b1adffd1260dfd38f103567e4268468885e99976186ad90d386b"
  ],
  "./fleet_check_sheet.html": [
    "c8c3eeac33743a7679643d3f9a0fb87480b1963bd6de0e2731bed744428a773f",
    "0e944911f010d12db53dc9a331dba803e443279f762ac6ba9ae2ce30d8fc895b"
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
    "f3615764ca7d35183cf032c74a781cd594314cc4ded0b7b1ac7a0c4a6f8ea72c",
    "376fe761a22e14d75fec4bb62add82680335dcfbfe4f499198ac32c01f3b8057"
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
    "837415dde03e57dc326d8e0d1f686cafe7a0b4da0465c96ac38be8b53d0c4f84",
    "a8908c7cc502a5fe6582783140921e9950e01c7011bd3f1da385238d46f7ac5f"
  ],
  "./history_detail.html": [
    "ab6137de48b973235a572cbdd1e69786c9d6fc4b01a577ce3b1188e0058cd1f9",
    "7da47d7fea99ea6f0497eef54397ed135cfcee6a069651ef201858812682bacc"
  ],
  "./history_visibility_settings.html": [
    "ff131fd81589708d607da0a1dca9c51f7e621e1d4a9412e38555d6a5bbfcab21",
    "f035af77eb9958bee401682040b47471a02c313ca6ad6cab351f330d569c9aa7"
  ],
  "./index.html": [
    "9c3159e73fed61fb74892640e4d9d74d9980db6fb0de293062eff30c730eddaa",
    "fdbd757efe3d1d33d2960031cc28f9c54e9d5b676604059e60ff26181db82fee"
  ],
  "./inspection_biz.html": [
    "c91278e0f84c2a6913428b337b49ae44d9ec9713eef5bc87b4bd63f9b1b05739",
    "3addd80cfb6fa9cd523a62038b0c8d658cf554ba9792d2377fa04fab39d7ec82"
  ],
  "./inspection_user.html": [
    "0ec4706ae723bc347d77725ce38e9be1f4dff3f81ab570c83f67e9fe55e50d11",
    "09bf6e952c39538dc83ad810747fd82ac6430c686c78fab4424d9fbc8fea3110"
  ],
  "./login.html": [
    "11e497083e023115712124eb6bdd824afe34fe974e7201792d0a71b957aa90e1",
    "0102804665c99e26d4bc08819ce644a443b247cfe0bb2cfb3e8c7d521c3a1ff9"
  ],
  "./maintenance_input.html": [
    "53c777adc6bfe6ee41df5cd09238f9ebf1359bb0628a81841b5c93c7bc2c0438",
    "3bf3b890d8472e79686b86d83324cf67163d04cbcaae9ce2a8257050869f6178"
  ],
  "./manual.html": [
    "49d2beae29c5fde3afcea423448bc0b4f5b6ab0f7d04b865185e3b1289a3962c",
    "5b8f7145936773d1fbb6b6e0bbe62f4854ddfb82c540679ea8a5ddfa2191924e"
  ],
  "./offline.html": [
    "edf9495a7cb7c9164b6e34bfacdab1fbb73669c4511877ab6a9e9264ddfe10a2",
    "3fa0e23b924fd410ecad96247a595211eeeffbbefaf40b2380d5d4a27d99a7e6"
  ],
  "./owner-platform.js": [
    "a550e285e9fab90f1409125cd689d938ddbae659444956701c16caf304e43de3",
    "4d3d35c29c5d2f223257581df0e1890ebb230d9ba60ca19efec9172b9f47fbae"
  ],
  "./owner-platform-ui.js": [
    "11c22159d8a79a34d1fc16a32c2ecb17eeb19a2546d715c4f75841e2cde678b0",
    "69a90f8ae41ce2234888dea1b5e9a3f68df7cffc13f499f83a0d55fe3e8ce669"
  ],
  "./privacy.html": [
    "8bd002d1279ff3ac36836d492d9a2b634ac1e3b8d4c310aba3cfd25c58716b30",
    "eb2e69232b09f934c1f90bb6d3d0205d2239a5a8cdcdad826319ac8bd39e800e"
  ],
  "./qr_scan.html": [
    "1bcab86268610d68982fe6ec74231e0b49b8312e1f6fce2091ae7918e1b04623",
    "7b23efb006773f7295b86e8ebc327090525f3eac9bf18d872be9caa10d241958"
  ],
  "./register.html": [
    "1a2a2c8a482ceb202cf1d1cea930e581f989c89f85c1b577587cfae139144af8",
    "81e2c2fafe53222829821156e0d9036ac8fdf971cd460e1c0c71362c945eca2b"
  ],
  "./rental_fleet.html": [
    "29ee950cd9c6397821d11438ca8bd4fe1db2618a1fe18e46ffed939cf70dd9af",
    "f169e311dad7590ae832275a8e97b8fdf0bca9f07b39ee753a006ce67ef9d659"
  ],
  "./rental-fleet.css": [
    "ccf0e020e20fb8be802aa56a136cfbcb62a44d607431dd635de2ea1f890e963f",
    "2f12fc5116567d9f308dfb7a7b9a820ea660f4b88670c2fff15e70945f2c23cc"
  ],
  "./rental-fleet.js": [
    "228ed6b594838daf829a7025b28b08d6b838af5c6dc7391d77616323e95c06fc",
    "e72b7a92a4f0e901408e2c8cc61aa539f4eaa4dd75b4dafbacd0dedd04488885"
  ],
  "./rental-fleet.v61.js": [
    "f9a2e4e05146a73c92664a72ccabe5a40ca3b3c541e5f5d9e8161e19f3a8c736",
    "f9de37bcc70d9f94883f686a3fc03a59436f1362b392572b9746c8dce8507fd1"
  ],
  "./reset_password.html": [
    "7e769453b56929aa36dd18f4e56b595baad6049d787fe98bba80014b0c861195",
    "48dde888577e264cca6a088f81361c899e023c7a095c6345842e3f1567718229"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./splash.html": [
    "a8fdb5ab29b4a187470891a0194223518d20a95dd21e7f9a49573b8fd5af437d",
    "da3915b3fcc7c97f7f8677e4273a64d1c9285b5fcc6b3d048ab35e0c9e213483"
  ],
  "./staff_admin.js": [
    "3c224e5d1e051a051d834dc4671270198e7afb747b42a0b5a14ac002817ed39f",
    "db9eabbaec7cd407ebbcc2580687acc5913996f215992e5a556a0af85f498852"
  ],
  "./terms.html": [
    "c7cdf1d67430c37434bfb2d2b62189e6b0972b9e34ee4007a57ab4adfced0ea0",
    "e57219d74e54db568cbf9de1f446431d71c55f075f10e79103d45cfee62655ea"
  ],
  "./theme.js": [
    "97666500d6c405a3c61c3a54005e177fd965b442136c9600cc0a391427964eca",
    "b8f2a37c6dd7d89a0b1d5a209260cbb46157e0786deb46c52cfb89106ce4bf17"
  ],
  "./tokushoho.html": [
    "225799d78d70bd00446dc2006368257ef4299ac45d36dcdf0766d85a8a4aaade",
    "84be1cc2b3ccd60ca4de9196895e6abb3ded9e3c8a72eeb00dcbcd7561120a62"
  ],
  "./user_detail.html": [
    "1c25d9946f9d85a23daccca89dc6e38c5321014ab69124f67c9f52fc3f09a94f",
    "0412bbe847ee225e9dc1f3af6d440f88505f1409834b2fbd4377564d7a6c0611"
  ],
  "./user_fav_shop_edit.html": [
    "9beb36b16f38dd8ab6a771ff0129f9b5aa43ce8ae6e754e4e7e2ee4d0f4b029b",
    "4610ca84bd8060a0c2fa4ef0f0acd21291975f3129eb708c9b780ceeef402fbf"
  ],
  "./user_fav_shops.html": [
    "cabdac2865514a8d17581cc9c9c273ad544a27b25788f5d7e7cbe7c0ec403182",
    "70ad63af41050d299ef05bd8cc5261168171f7c0c4911acb3e6d1c1ff75272f7"
  ],
  "./user_history.html": [
    "12347e8eb9e34c81b664d29069c44827e3154724f809f955044f4e829bff4c55",
    "8bbc8ed440aa28d2aef2d854650cfa613f5394599f660ae264f136c6011f8752"
  ],
  "./user_home.html": [
    "1548307f275301be93cdd1f5e5603810f3f82d126312e248f61e5acc374a784e",
    "345bbfe7758ec070deb1de4ad3977d5b094110f98e572e38ff89f21dc7bae780"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "f4c7a84cb9f943b921aeed96862f246ab5948dff9dae0b49955b6e67a994338f",
    "64c254e489952ee7cc96b7c25375f676f82fdcaa63709cc03661463d7f26e9a8"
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
    "eaaee1074e35a2f7db744f8fb99d3ec7dfe4d4ca480738a80eb425920e114f9c",
    "7973ec80f5c18d1ccb8a1198a003c0d599d07e535cdfb8d59a7b7ada4edc19af"
  ],
  "./user_past_vehicles.html": [
    "3b76c4ef88388be6b52d155dd4965dc0f8e84e1d3d74232368744b33fc565635",
    "27b3b608093533714356c67d15759a021fe05f68d6ea9efc241af5783c222d08"
  ],
  "./user_sub_invite_accept.html": [
    "99feb8efcc563f7e775496e749dff148f7901d5f3a2525dda6e5ced55cf74424",
    "2de6cf907283c5d408c63134c943746b1b190feaa2dc7fe914a5f987c090c71b"
  ],
  "./vehicle_detail.html": [
    "f7da335a672b07f5f6de635d2445c3e28c7f097caa3c8c89ae0c0c7fd58cce23",
    "b7c854dd7d58f5a9a5dbf77ee7f0536278047326921502af3fa026a25e434d6d"
  ],
  "./vehicle_info.html": [
    "f3a7672baf37d25c341b61b135a111bbc238da7d8c03be4c0b4c455af9126379",
    "11caf0868a80fc93584087f51996a8f8522978e592ce826045eb92e5b4781a13"
  ],
  "./vehicles.html": [
    "10baa83cbbb0d5f891c793a02ba62b06bf044ee1298c7e1139cc1edb664dcead",
    "1089f0064178a0b9fd3627c12d316170f8655d4d9a67d5f87d10e1d2bc2922de"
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
    "0a2a34994427366b5be618a15df97b1832f952de3c33b919bfeac1aec1a99dae",
    "cab3a72fc45283e67b62861b2974ae751aeec9ce57bab4d72706b903c3b366b5"
  ],
  "./user_detail.htm": [
    "b34a1b106c57b0c1689722b0a1c3fea231889c5ee39872ed9df10b39f9a73fb0",
    "239dee67da3af72525f9cc1f3e5e625fa6668b28346809a1b133fcd5918ec579"
  ],
  "./ring-vehicle-sync.js": [
    "6d636ff63ef507ae23c3ab829816fd98065967f5b3609c141ee9a830201b2831",
    "cc6c3ba54f02366fe64254ce4d5e62a2965359ed04a07bca22c757a5bf50ed9a"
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
