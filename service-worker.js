const CACHE_NAME = "car-nappy-v68r9";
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
  "./common.css?v=20261208-v68r9",
  "./app.js?v=20261208-v68r9",
  "./owner-platform.js?v=20261208-v68r9",
  "./vendor/qr/qrcode.js?v=20261208-v68r9",
  "./owner-platform-ui.js?v=20261208-v68r9",
  "./gemini-ocr.js?v=20261208-v68r9",
  "./staff_admin.js?v=20261208-v68r9",
  "./vin-search.js?v=20261208-v68r9",
  "./fleet-check-sheet.css?v=20261208-v68r9",
  "./fleet-check-sheet.js?v=20261208-v68r9",
  "./fleet-check-sheet-pdf.js?v=20261208-v68r9",
  "./rental-fleet.css?v=20261208-v68r9",
  "./rental-fleet.v61.js?v=20261208-v68r9",
  "./theme.js?v=20261208-v68r9",
  "./ring-vehicle-sync.js?v=20261208-v68r9"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./admin_dashboard.html": [
    "0eeaf215cde03f9e354a9f6fecd241be3e40223b83300defefa812a617b79814",
    "d26811b09b36112d250daf50bea2a32a7378f7c0c59f521ddd0dc3c76864a828"
  ],
  "./app.js": [
    "34aacd002e8ef38e28ee87ed15c1a42c67e1b17e82597d7f1edd3bdf9448545c",
    "76f287ed77b8b650e9be45b0c90307ba71ee22ca737c71b0ec9e554684a91d89"
  ],
  "./biz_register.html": [
    "e737a3f79e7df42ba704c54615c92c9f04493952c87e70f9a90b95722fa1daef",
    "6ed0b36574aed1899c6ca62fd4e12a93062e6c01a576654469ab5ad580df93f0"
  ],
  "./car_add.html": [
    "113090d0f1d9aa601aceaa3ca7243ebbf0144f5b401050d209c7a270809b64f8",
    "d40c34ec48143e2606b0884b0bc57d0fbceb3d1d148cc2e26ee4776c8402a2a5"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "8a18256f0dee9315930f95c1ae507b82868d1c42cd36b6d9d83b53c84024055c",
    "3e2e7288b2a51389987332f69049171ae59baa4275c7c58492ba77ccbed20e57"
  ],
  "./common.css": [
    "5e69cb40f769b5304ca740f17297eec2f1a411728201f772ebde1cfb19a77cfa",
    "999a85b571f8d2231945f91f695d2ad7a650ce22760d4a20eeb532fd707fa01b"
  ],
  "./contact.html": [
    "f1d4e5560b2f19fd83884cdd6ba277c79e43f028989d49694b77a2e01ab099d0",
    "f3a012b6584b7d9eb18de1ca5a96a9f9b38449b741ad4359aa51c6724c84094d"
  ],
  "./daily_history.html": [
    "50bb5363a52ecb996424068f243ce9a595681e90ca3a08fe7be86402d5fc6e07",
    "a5fc8b260257f5f53a6f216a199f5e49b8c6ead9db236dc010cd06e29001dfb7"
  ],
  "./daily_history_detail.html": [
    "d2130c93a48fdeef370ced4300a943db88ea9f973a9b34bda7959ba644e9350d",
    "d624efa8f8b37e654d4a4ad97af039bcc13edf02fca41c86fed6906cf6946ee5"
  ],
  "./dealer_admin.html": [
    "5eb82b414f4c6d93299cf15f4f998275787149a8d00f106d7fd8ffc21b0c2671",
    "4f4db0c1228f949476583cc448d681aaf4dc80d19a60907f1f50c884b4432130"
  ],
  "./dealer_home.html": [
    "ac3c9e7cb0124d85d16f0f2c5e360b2028e8f7a34a11afa8ca052e3703848ecc",
    "1fa22b0c8b27e0d95620d7771f810bd2dd38d4953d8d9588813237eb8ccc1d52"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "dbf8f10374ef7a8edfa114ab0c839badc8352691d0e66f23f82d5e105e91aacd",
    "086ec5dbf8c5b35f2ded4dcfbd5889d009b60ed403b32c03eb4aeef72a6fd2c5"
  ],
  "./demo_preview.html": [
    "dff0ca3c1e737752b009787ca690b036a17757dcdeeb1ef6d20dc64aac97e223",
    "3e984119c07b91144ec8e6f66e280305e701c6cf1b705e138a5d086718f8e4b0"
  ],
  "./detail.html": [
    "184c14f052b42c67bc4081086419c298527a6ba52703296ceab3ae3717be3f78",
    "c04bb426eb055c15a3343e2a40f76c182e597520e99f1929811c6eff8df9215d"
  ],
  "./factory_admin.html": [
    "ecd52a05d4441a0f02925aa452b5869b378b2614c7858e142c3bf99d7ede14a7",
    "792e323cd0c1b1c1dc6fc82063c54a5183bc432d26c90f2604686e2f5a7daaa6"
  ],
  "./factory_detail.html": [
    "1f3dd85c263e6095b5d9db7cca2d37080794ea29e97d9e0257905260b2e1607d",
    "0ac88a761ca33667c80dc3ea188b6a3a04b1842dd98e6fea7994e08cd63ede18"
  ],
  "./factory_edit_detail.html": [
    "85060d1ecdcfa086ca369f72e90cce196ef637a536c30a9c99ae7151f0628bf6",
    "eabda04de67d2c1658933f3044b5ce3c31091cc0d2c6c90c6ef79f00e2cdede9"
  ],
  "./factory_edit_list.html": [
    "e6132449fb4e51e3d0120fcfe6c2a673a115875c3cbdce5065adf0ca59fa8349",
    "c0839efa414fd9864742e7ad3bee4e8cbac6a93d6a9d305aec288e0cb7adc1d8"
  ],
  "./factory_history.html": [
    "5becf7ccb74acbd1beed089c25dffb0f3120f08d2bbc0b8784c56a75f1df454c",
    "87de2118a8b4849bee0371a0cf86729abd1653914ada0f3647fab3be16ab091e"
  ],
  "./factory_home.html": [
    "d6154eb972d7377329db32d4233eca5a46c24985a6e48a9bd3e7c9897d9aee4b",
    "c2341c04c04755e45d92f079412981c88cbc9604da3dd2f0c88580fbded260de"
  ],
  "./factory_info.html": [
    "a4e11322c087031f76ae2af85a6d68d340b6602fd872a122f3c843dbce1e50fc",
    "eee1aeb36c0ec3855394f896b49864245e66762b71d064f9c8327282d7f1b391"
  ],
  "./factory_input.html": [
    "da6488918081c8a2ce4842004870f80139b0747fd412574075780c4c82a37395",
    "3045b18514453c10bb533addda9c052db230b8787804aeca772e65b91abd32b7"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "fa384296ad2ec64ba104a35879d260e3efbc1490811a3612797415ebb4aff6a5",
    "68f73064803d24c5c79e347b32e1e936976e81b8f66d9b4dfc68afa7bc046774"
  ],
  "./faq.html": [
    "0c1c796eff53ba866af5a6eb0ef4a69401dc1eb1c772278f7484504538e0c3d7",
    "0a9fef28b8ca13b6a77148cf6cdded7d139fdc9daf28954666b06aae57866ed2"
  ],
  "./fleet_check_sheet.html": [
    "f87b3cd55de3d22d5d6cb3263c367de09c8d2979e1102360bf11c24bb041b2e5",
    "f94653ae1fe0feb1b29d2e8042968ba12e21696c31d5b9e10d1f313c390aa698"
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
    "3cac42de6be5a9b97c9b3b7794632dd93a5aaa7434bbdc50464c0b62b9ac439d",
    "0ef65db7a6f4bb31884cb6505be8171fb44ffa6d8bb19bb02bf4df53069956af"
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
    "43cacefbf043f5ffec1fbf84d6402f8585715f75b02ead577ebc1f7602052c96",
    "43f9f7652675d94b1913b6ee117fb7e84fd50c4db1062f7c94cccfdebc52898b"
  ],
  "./history_detail.html": [
    "eb691bfad4a3ac86bd38240d3e854cb23c068be800d18cfd83fea252404525c2",
    "7650df419d1734f0ec1ff1752345c2d42ba3683763ad29483f5449bff893d20e"
  ],
  "./history_visibility_settings.html": [
    "6c6d045039b9b0508fc6e5bf66057852353c22d4840ca08ad38740696d00e98d",
    "3efcec0e81d5f540aab1bb250383bbb0fe5e79e7d863e0bff1392416bac50af7"
  ],
  "./index.html": [
    "efa3f05e81a0357cdd8d94cece5f0b8bdff97968091cec4321568126cec2a115",
    "d283eb989bc547703f1c0580554ba66b25d421cf7f5658dcc4557915840b68ec"
  ],
  "./inspection_biz.html": [
    "27cb44df271700b80769710c76c04ad35b53f48f0f0b2081d4702ab5a484125d",
    "b984f79435bfed48856f3d40940341383a222cd6fe9b6d2ec862f5d8cdaeb253"
  ],
  "./inspection_user.html": [
    "233be3fc216252c809cfa4c6a8900ad8c736a247495785da95a7f04ba9fdd8db",
    "e0a9e184d626c4217451b76ab4b98a00a6bec24d3cb78ae8e1b0a449200f9828"
  ],
  "./login.html": [
    "95819c9519c1e15fd157bd83d1bae9f910824f51d4ff44ce667eef17da600f04",
    "39d46d3015070a226a83b836794f0689d7302fa2ae522d98b36e4053caf66ffe"
  ],
  "./maintenance_input.html": [
    "ab3b02647d0bb6462b83b23f7133ac70564f3b66c51e817f1806018b7b04282a",
    "e35a61343ec26e3ca4356af623dd7e0ead63b398b734b1608547570372a9cfc4"
  ],
  "./manual.html": [
    "574f7b4728c1e62d2690fe72127cb6530bad232bce13757cacfa3a4aad4a7b34",
    "5df4198158d5b5c30f1e41a4bf629a585b8014acecee9d5e61023ed78bbc2b3f"
  ],
  "./offline.html": [
    "790ef4ddcd89d4212026ebb6a8d642470978eb6e1eb63fb22f53cfd12da76941",
    "98006b186b1fcdb0e3d302424ba27eda209c15b787214a1b2b1075647e70c752"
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
    "6128ec2abce366db3116692d1dd91b2408152754f99b58c2a04ad71c6537f90e",
    "874d9ad5a686f2acb5e2c298438a135a186cc8d5feca30e5e1cfb23cd664c173"
  ],
  "./qr_scan.html": [
    "7ea5e4c17522733a7b284405fe165b640c70efd06bc9047a8440b54b582267c9",
    "c77e5cfcbbd2ad185fa19569ea8dca4e185cc7631e35d52f9b7eba9ccf65f174"
  ],
  "./register.html": [
    "baaeee2089fc3d8ae5b04ddef6ace10e8e5fdd6082f3262bcac320d8eaa53953",
    "24414a328534529187b6fc773c1f119380602e32ce182340557ebaa091325a5a"
  ],
  "./rental_fleet.html": [
    "e4f721e8f00fe4edc3f5c15719194028fb3e9afedc3ac9720dca36aebfdac2ff",
    "b7e8a3da4abb851966a8dc5667bd2baef6f9d2ca159e30475a923bee06ed0e9f"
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
    "2514574913c0f33641d11098a06bc4a18850f26764a3fcaa88ed5bfbc3c73cec",
    "08a03c0ed6ef7b7aa342ba940f32288a26d94b6374736374d79641071f3d9e9d"
  ],
  "./reset_password.html": [
    "984da556f99f618155f8051c5ded45a2a59bfc3e97580409f2a1513bb0395235",
    "1ccf7654c6d4a18fcd0dcd0765eabfb8f9f87bf37b4752bba6f95e739c5b2338"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./splash.html": [
    "b4d34d6b5f8cdc8c4c5e6420a07ef88238b856cec2c62312024abdb4ac5d5220",
    "9bd27cc92fe1c6624f4ecb5fbc3397b7a5ae7d2d9ca0ff15fd8fdbf3921d5797"
  ],
  "./staff_admin.js": [
    "3c224e5d1e051a051d834dc4671270198e7afb747b42a0b5a14ac002817ed39f",
    "db9eabbaec7cd407ebbcc2580687acc5913996f215992e5a556a0af85f498852"
  ],
  "./terms.html": [
    "5ffecf6c04aaa0c59e432e2033c1b2e6c5359521b5ffeae4e148830b8f4bea30",
    "a2bd5182a9f1147c26d4b4e16354d7d97ddb5b6f7a690311930592de69b05b70"
  ],
  "./theme.js": [
    "97666500d6c405a3c61c3a54005e177fd965b442136c9600cc0a391427964eca",
    "b8f2a37c6dd7d89a0b1d5a209260cbb46157e0786deb46c52cfb89106ce4bf17"
  ],
  "./tokushoho.html": [
    "4f680d36042224703389e1cd28f78ac6b346cc52e07672db16bd1bad7bd55747",
    "f17b6ae4701575c449a24d819ecc4a164e982169b21ce497f513332568dc414d"
  ],
  "./user_detail.html": [
    "1a20ecbb9360ff15a7617b39789e4f8b495aea88ee6f44f20ebcffb2d2581e50",
    "670659e02aebaed084e976e0cbe2fdf70e2fd39815ceb83a1c516fdf17f68a50"
  ],
  "./user_fav_shop_edit.html": [
    "1e36abcab546adf60147a3a3b4828f5c28d6f05ca34bad6ae087b92e7f7fa72a",
    "37a3fb6bdd997f559c1ac37a6c97de89e57f6228cb58946b83c7fa768d56969f"
  ],
  "./user_fav_shops.html": [
    "57c6264892c99f501928f526b6bde04c0d1eb3e7ed65cef191eae61ca7227293",
    "e46ab54aa954fe90746b7b6be1e808cc22d4ea4dad2a280d1de16659801a8c5c"
  ],
  "./user_history.html": [
    "ad6b1f15dbf2f2572f771cab26d938e72d583ab4b59961d95a7ffb90f1175b15",
    "2ea25cdba7422f32538b9ddd409617e9a2941b028dc3db45c15f847bde5ca79e"
  ],
  "./user_home.html": [
    "f93b5271861f843ebb4a26b72340897e9c5314e1129582a73ead5ade245da408",
    "1c8779a799844eccda2a3fe775ad59f3c46e6ef515c29c77e190e1a9698787b3"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "116eb00f005fac4887cdcec2c6900994153ce67a7f41b73f2a4ac30af83dde6f",
    "972fedffffb07e9c12010ddad82c4ee154ca2f51e357a75c8a07377768d6c0bf"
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
    "94f903c23b0f7828c3c4b210b15ad70a43c5a39b3456c6c1073d1056d641667a",
    "68f16aeb998bb1ca92cf76ac13bffa0c2cef126bcda379179bef9821c2301bf3"
  ],
  "./user_past_vehicles.html": [
    "b3b47486b111bec0fd6cded4a8a04d31489fcb77de782f29f42eb62de33343f2",
    "57e151d8a3f0d7536ffdef559f5b5a6dfabd004d0822dac712bb1e6196cad74a"
  ],
  "./user_sub_invite_accept.html": [
    "338d908d27ce89e54fcb715df50f9abc15fa0c3acfe3e1c933e937fe5f26e62f",
    "bf59b6ae21959479a62108e8517239b504d27a508046c2a934dfd4b1f5a785ec"
  ],
  "./vehicle_detail.html": [
    "b587c08320bf7db30304c3424a82980aee97fa06546d90f4bde105b4c294410b",
    "2a7a696b531c58705bf88dd079a33cea9c8b7018230328e4e7224f3599262f13"
  ],
  "./vehicle_info.html": [
    "90c0cb881fc6c92cb960dcb5a13a564da5144e43eb713903981607b9af43e98a",
    "a31bff6aca79e9122fa230784606324cbb44b580951977502213db6d80731b7d"
  ],
  "./vehicles.html": [
    "60a0efe1b01942a5c98873e2ddc0e9c30cc317b68095b1c709d6cb2ed69501d5",
    "df470306df534a766e3014ab6828c81d524b245ba2948e7380c449f05d66884b"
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
    "9c0b1750584110855a53f33f24670d040db7d75ee470426637122d4204e535ef",
    "faf26fbd9e2fe8e953cad103576ae7e27988d82aad9215ab826ee2138e466c55"
  ],
  "./user_detail.htm": [
    "d9a3ab4ab5df31a6db5142655becde81d39ccef4c272b0ac82304221789cc3be",
    "3ce201c403b0545b86e67b5eae7de2c5e28f1631a8f20dae8e072fdee658628f"
  ],
  "./ring-vehicle-sync.js": [
    "3903b7208c9d327693a923d6cad23a56034d2ca7c2391abdb5e2318b1de1a804",
    "bef07f77dd019e2dda5921e2b1253ca67d6b0741702682de6d12eaa9af9c8134"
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
