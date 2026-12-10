const CACHE_NAME = "car-nappy-v68r9-preview-prefetch-v2-acl1";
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
  "./common.css?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./app.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./owner-platform.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./vendor/qr/qrcode.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./owner-platform-ui.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./gemini-ocr.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./staff_admin.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./vin-search.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./fleet-check-sheet.css?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./fleet-check-sheet.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./fleet-check-sheet-pdf.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./rental-fleet.css?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./rental-fleet.v61.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./theme.js?v=20261210-v68r9-preview-prefetch-v2-acl1",
  "./ring-vehicle-sync.js?v=20261210-v68r9-preview-prefetch-v2-acl1"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./account_withdraw.html": [
    "73794679d589184c3608bb4327df8464324ac9716afe8a65781bd0eeff3c5809",
    "057b1f1195283d09976fe89be2da8fa087fb08ce5d2c59c31bd139158b33d9e1"
  ],
  "./admin_dashboard.html": [
    "2aaeddef9c072e8b2e98e393683cffe2ae9da268a73031ea4cd8f9c7ef022e8e",
    "b3dc21a75988eddf61d55c9935768abea78a2346b47004a17c1935d09769808c"
  ],
  "./app.js": [
    "968986f3e58c67248c0553043248b8632841bd35a4cb7222d9745546d22d7279",
    "859d3d696e07d97f3cd6a8905de074c8906b6a3ddc781a1f3b3c647bbe6a4679"
  ],
  "./biz_register.html": [
    "65d4fad19775a4723c5aec8f565fbcea8dcb408a1e1300c625b00126e8f40d60",
    "49cd70c903aedbc7e740db23b01d4c2e0bc50bbc7329faf6707f6fded43c6c73"
  ],
  "./car_add.html": [
    "76dd5cd1800adafa62065b68fd3291e4213548cac5c14e4b4da067d6fb6a1f47",
    "5bbd04c97ce12cb1298e5140f6e46d76045d32da575765502583cdbc7bcfebd5"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "f7bccf555cd3db6a74a311a72373871e00e8dbb86c6c97fcdae7fedf31a609e5",
    "51bc6e7b5e60d6b5dcaba7ca4d145545c79a8d74d24b391124d68ae935e30b52"
  ],
  "./common.css": [
    "5e69cb40f769b5304ca740f17297eec2f1a411728201f772ebde1cfb19a77cfa",
    "999a85b571f8d2231945f91f695d2ad7a650ce22760d4a20eeb532fd707fa01b"
  ],
  "./contact.html": [
    "ff1ca20a8388113331ed3fdfa23ce2a3bd9e8a630e343f82b61ad81299650d8f",
    "9d1c3235eaba96f5cec3adb5d630a9c889a0d9933d778ec4fb9c985c0050ca4a"
  ],
  "./daily_history.html": [
    "be27a81c899229a6973c700d5715bcefe61d1a95590fe22d2bc246afb3bfe4a3",
    "cec79ef5f2d4e7d06d4f367f28ea25ece44f24fcee62af46949d1411e6e47479"
  ],
  "./daily_history_detail.html": [
    "d9e2015ea219c9fdb43b209f56c1f0336605a4115f45f2fde73ee09b692c680c",
    "fcec1b2bbf9d6693aad0de71192bbcedae80bd2b11f4d9a99bdc5ab2b6b496b1"
  ],
  "./dealer_admin.html": [
    "2f3f2b83378a53df64de75ff952ef2af3c331759d7d8fef96981b320b72bc533",
    "cbbc06467fa054e33b26ed45105708bb470eeed2b7e7b9704ad67910e5652d47"
  ],
  "./dealer_home.html": [
    "663836fbc59a790c3f4090dcee932e9d8c3496c272e230b89fd141237b06aa58",
    "88cccc84fbc03095789aed003a062d343d59cccd0cab289387b69b84e4f5c5c3"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "4b26e17ee7584514ebe1dbffbaed90b1de6ac0c77ed6b6fdfa14fe5680ccff1a",
    "7dcd6b1987ab8da71700c8fd00c04e7addf58f711c153bd8c3122bf9231c7243"
  ],
  "./demo_preview.html": [
    "e94c1fd12008451f5f078974e82791f0a6dee608fcb3a4d0adce2150b08c86a8",
    "dbdde9f74f10f3b2a914de262d22d3ca5f3dcbba10cb247b504c01041875ca5f"
  ],
  "./detail.html": [
    "1359f58c609ee5f31941e4238bcc33290241eb79186df26c76ead8075f79050b",
    "1cd020e5e838daa7ec3b941e2d3774b58b2e3a0a5923ceb121291b9491fdd4e7"
  ],
  "./factory_admin.html": [
    "ecac1a6252ec2dfef79f47954474272962e68656c1f3459def423eaeeebac73b",
    "6c24241f7fbf59f93f3097b89bcf70583aa869ea5d38169e1bfcf1125b6fa6b5"
  ],
  "./factory_detail.html": [
    "8d363ea6e302548aa18d0a31d16d7de8194770316ebe30459e0d85c6167359f5",
    "1f0c5599902c947f2cdda04762583b8bbefc952ab0b6607c9870a4aaa40992a2"
  ],
  "./factory_edit_detail.html": [
    "9f3803e2e61061d2a541e898e5a9679ec0fec4d9a44ce0f017cfdf4715da3f46",
    "abc8a882678072075c9544eb79102d2c128166d300ac7a99e5f179527c4e3957"
  ],
  "./factory_edit_list.html": [
    "d331d6184c9f3b379cfabcab8c4f80e4a70744334c9ad5a62a812650c78d7457",
    "7d2fddf7e67dbf0b3b4896aeb5c2843d7d00925d7f06516d8b024ea5fe3e26dc"
  ],
  "./factory_history.html": [
    "ee6a7f567bb28481e6febb69dd622d5e2a1ff46a77d39444c1505da75cabd58e",
    "4bd2955f214f1d22f05d4cb004732914f42de0643c277408ed196f3e16ada448"
  ],
  "./factory_home.html": [
    "ed16415c135438411b94cc6d8cf3dd28f641b33f7e40cf1d29cb94664724c5b7",
    "1ba4bbf588c0402579568d5fdc60d77648d5d1038c808c2d4fc8273550a6bde4"
  ],
  "./factory_info.html": [
    "0919a47c086582ea76704ae2d8cbdf6decca09a4a48e77cef07c44e43dda104c",
    "6c03b25538e16e0e00b806c75b72e6369add2cc9b1c710e9ad5a747c53dbfcd8"
  ],
  "./factory_input.html": [
    "f051b37526c093281daeeb1f2f2d766272c5fd9e03814b302b03257554931c1d",
    "b91c14715d11c3280d3756da075a089219f09122524953effc5b35befbd5d5c1"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "d7044d560c244d8510c1a8db32d2baf3a175e822a4da7d4d0022b17b23fff380",
    "1ca2a58a66aaceceba9a13f31f090c70afce490c2639d226adb9444b645af11f"
  ],
  "./faq.html": [
    "0372a55ffefe2525af3fdd95b071da336cc1a8a9257ff8d3bb4ccb688b15c063",
    "1b1d9477fe2897884d5a54936407f7d0854afaaced18f10fd00616ac1b5d138d"
  ],
  "./fleet_check_sheet.html": [
    "12af1d8b026978f3380c450e59fbfd18c35a7bb647fdcd6d761f8ee8276aa666",
    "150392f639ba5c8f58406b5ea8f3247d117b70bb0ad68d2b26e6acb4909d1a7a"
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
    "43388da68836f52e6fe9f66ede140f12545f79743da9adaa107c41bb10ed02a0",
    "d085b6c2d8ed460f6c81d85366c77c57c54e9a8063eb778b6e69ae740d7c6ca5"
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
    "dc26e65c8f42e562673121e89724817c26b67d222da5ee599ea5568e9bfdfcec",
    "3ff93455724286e17e3bd600146f5ea1f7d334d2ff8041ff278946d971214b7e"
  ],
  "./history_detail.html": [
    "ea6a75b87c7b722037b3190de50451e58cb1b076b22b7a37d7170382d2e7e7ca",
    "847ec7db13b47a796996ae5f1f7a90d60bccbb5aefeea2cd1ed9248a0b3bf96a"
  ],
  "./history_visibility_settings.html": [
    "d688ba1e1b4dd9fe3c7546e13b870e0d5d8b37485710d1cbcb2b66a8179caca2",
    "bcd9f8beb2ea93d1d38102605fc8794255df66861b43f1c87f14e18b2b3e0678"
  ],
  "./index.html": [
    "88bfebd6ed1d0996e5c959e339fbb2713f87e335d2cd69d571d1b96bfcb04cad",
    "7989c9db83b21af5748c2b7ce2dd047bc136679ac437799f2ea816657ac7f24a"
  ],
  "./inspection_biz.html": [
    "3fe29bc2b83ab5dec573b8ef3f529ddf0d4680894beb4fd29a4ab25231b795c8",
    "5fa4b986bbee409987f7296e2f3a972126b141cef32474d558b49676479fd7e2"
  ],
  "./inspection_user.html": [
    "98a06083cc483694c19bc6a2f12654ad7369455e8aa186c0628a342a83fd55f2",
    "5b1b481bcb4527c99f1bd5be622853f21f5fb0ac073c3d026d67e50e98635fa1"
  ],
  "./login.html": [
    "7b570b311f8fef034d58748a1b09300ec5bdb7d814c2410843ce2f9dd61959a0",
    "4dfaa6c8931e719e0b4a0bacc8a2175181fb0842d9dc29d3b91e786c85d14e55"
  ],
  "./maintenance_input.html": [
    "483bfb8d4344f8c94c6ee6ebd31f1d002b44d538fd9d57e08c6a97760eeaee64",
    "478681891817694fe12a94c34c7fcbd8f862bf87d99d22deb3f824c487d16751"
  ],
  "./manual.html": [
    "9e6372da6bf847eccb3def3b015b73a029bc884f00177932c8a665eec28331bc",
    "cbd8d072f439a5ab6f2b25a9020119c65dde34e4eab195f4d6a4913680350924"
  ],
  "./offline.html": [
    "8e7c6239219410b7861d40e8f09c5fd1a9f00b9a2e21ed6b895cb4b7bc46ffdf",
    "7c51d5af54b4b37349c8ac894ddd38f3af98c0a69888a9712f8e103c4658b9b8"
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
    "1404df6d2a22291d693e52368cafd385d8012ac9f3e5c6dfa2f048339913ba0e",
    "929d66d1872e8bb3dd783fdbfcf5dc39b260e8b59f86623dcd09bb5229c61fc3"
  ],
  "./qr_scan.html": [
    "a0aaed32f992564070359958baa7e074c422561ac8845b290f89261fef82b18d",
    "221c27d5005841abe276d7be950438c928742de052314b31fc5276b3df9946a9"
  ],
  "./register.html": [
    "892c1f718a5d9d0469a8d90a66d8d4e51f1e9718f26437b921b91e418a38d3f6",
    "11788e885fea63147a9eafc81728c8dfa7996e006a8ac2a58d0e92484be08f65"
  ],
  "./rental_fleet.html": [
    "2f9af9843f19c4318dc20fbf41972f994dc6701b826f1cbc8438b850879799df",
    "702b917fbe1300466116e94d3431ee56819d6502f724da6b9dfa2699cc748f48"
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
    "3f29cfc6c66d94bb8ff8681856569ff65b862174b3a0debce9aef9b0286d5a5a",
    "eb221e53ff02af9bd45588295cdc875b52f7696959d863511306a0fc86c9a591"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./ring-vehicle-sync.js": [
    "6d636ff63ef507ae23c3ab829816fd98065967f5b3609c141ee9a830201b2831",
    "cc6c3ba54f02366fe64254ce4d5e62a2965359ed04a07bca22c757a5bf50ed9a"
  ],
  "./splash.html": [
    "f0b810b09a1a0bef7701374d10fefe4325a007121c2f1b468fc6981a4182cbae",
    "98ca662f89363e8c88b73d4fd533cc84fd87275472182fb73b2dd14873ab2572"
  ],
  "./staff_admin.js": [
    "a712f95017bd34d3ed400d5d5f9e33e6299279e1316e3e1a4fff29dcf0ffbd17",
    "261397afe77377655e30daacc11abf15ac3466610235115be1ebcf9f121930bc"
  ],
  "./terms.html": [
    "6325256ceaa93c714c0b3322a37deb1a05299a5327725e79a4007296a53ff3de",
    "468d1e83aa644e6c26f42633bb80f75a7ab5a2d1ae0eef9e1e2cdfd1877452aa"
  ],
  "./theme.js": [
    "97666500d6c405a3c61c3a54005e177fd965b442136c9600cc0a391427964eca",
    "b8f2a37c6dd7d89a0b1d5a209260cbb46157e0786deb46c52cfb89106ce4bf17"
  ],
  "./tokushoho.html": [
    "3ebfead2d3a2d565134a8bc2f9db9a49ab820f7ce7776614d83bc925bb39616d",
    "a306a58459175a063032219676937aacf178e819eb87e063429c4024e44d6487"
  ],
  "./user_detail.htm": [
    "8df519d91289a3a38bc1f2708c5705783d83a3b35265491f9e6a19244133bbcc",
    "be9c6a8ea52c2c0725dd9a633982500411d619a003bb3de3a604a626cdb7e299"
  ],
  "./user_detail.html": [
    "1deca9543297f906b4d3af7dd71b31684c6ae152fc2231fdaea388177a4be8cd",
    "4ee0ba7f66e0858dd4956bdbbd352956a9bd5d9b3486b71c41bca7a45eebd0a9"
  ],
  "./user_fav_shop_edit.html": [
    "ea1c129245d93fe638ed7f196f9661092fc155b6ce1581c9b16aaa541a258df3",
    "c60f91a94e3d023fb6a2a69a7cbfe136f00ce5eb4f37866beb0f3a01d0ac96f9"
  ],
  "./user_fav_shops.html": [
    "8aaf82a2e6cb943e430f367a37e09b7ee75950d0cc83bcaba848cebcad077e42",
    "dd608b52b10c73b9bfef45b8359389ffadb55d6c45d6399bd96b77205c502609"
  ],
  "./user_history.html": [
    "86b8c9a0bb46362d46932684df5e0cf6240bc619ade81a4394ec66f1de5564db",
    "04e44a58aa7f6009ba62c1ec7b6a13a50c7e6d02e368c4fae8d01169dac0ccf7"
  ],
  "./user_home.html": [
    "3296520c435c728fd2a8a6bd87b95cff561f3ce2b42e3a527d2614202da20577",
    "7d5620c197e5a56822003eb983ce91c5e47d94fbdc4e40e98730216294237e98"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "177c9ce71420f5095d1f024333ab9201aa34c97f41889c8e71dcbc45b6a5f70d",
    "5d9a7e74665dd25944cf28f46b3c1876cd5d0671fe508e1bae672cf3031725dd"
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
    "d8b999b307a0d5e1215d1a0848b5c7cf8633b2f5c62276f6528f9ad40bcf5038",
    "7f4167d3db64101c54c4e39d66b5cdb5fb411886831f54250054e2587f0e1057"
  ],
  "./user_past_vehicles.html": [
    "f557828b9b7f7246d547b562e2ca74aba7efe849d00b4ce99884cf3aea183df9",
    "f1eb52db58e35d6387b35e21784e31692b16b3474ad401c39e46eea87e7c4d63"
  ],
  "./user_sub_invite_accept.html": [
    "4a5b812a37015d5e03289c8f92c747785b4358efc71187caca2604f507f3fad6",
    "9af0877ec2d3e22cb76f431b68b16cc74940f315bf816a62124178425f7c6958"
  ],
  "./vehicle_detail.html": [
    "d2bfa945bbdc34254f17149270ede920416a27eb103dddb7327f4fbd4900ef40",
    "e664a2c8cee8c3e81f40570ac02a7fc30ac1529c115e005f7f4520babc5b45b3"
  ],
  "./vehicle_info.html": [
    "9600d910c6dc77d8e1cf89790966eb78e6d50056acbdc677ffb81c6b4b1906c4",
    "2cf4e424c80f2e18b592f2f6ddd149153324527de77945e0777f25e76145aa0a"
  ],
  "./vehicles.html": [
    "ae28a0207cab8a46710fadb4b381e700a2dce3d8beb554b7f68abaee2eedc9e5",
    "f055996dd84c8697f50478d056635907c5912ed2e5ea05f99c48fa50128067ed"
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
