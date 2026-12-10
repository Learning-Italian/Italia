'use strict';
// Transitions connues et limitées à la révision pédagogique V1.4 → V1.5.
(function(g){const pairs={
  "ecoute-active:EA-A1-018-01": [
    "d73df22e",
    "7b34617c"
  ],
  "ecoute-active:EA-A1-022-01": [
    "19c5a82d",
    "8b7bfb21"
  ],
  "ecoute-active:EA-A1-026-01": [
    "ec822ce7",
    "59788263"
  ],
  "ecoute-active:EA-A1-030-01": [
    "93db47a9",
    "1b888f64"
  ],
  "ecoute-active:EA-A1-034-01": [
    "7ca46f48",
    "11f16b88"
  ],
  "ecoute-active:EA-A1-038-01": [
    "c29abffe",
    "70c4e73c"
  ],
  "ecoute-active:EA-A1-042-01": [
    "2c4c05ba",
    "f505028c"
  ],
  "shadowing:SH-B1-003-01": [
    "67ba153d",
    "8328e2aa"
  ],
  "shadowing:SH-C2-023-01": [
    "d0d121b2",
    "14ca0db1"
  ],
  "shadowing:SH-C2-050-01": [
    "4900735a",
    "f2cc1a57"
  ],
  "lecture-ecriture:LE-A1-003-01": [
    "b3049e22",
    "1dccb6f3"
  ],
  "lecture-ecriture:LE-A1-023-01": [
    "ee00de05",
    "451e3854"
  ],
  "lecture-ecriture:LE-A1-028-01": [
    "566a15d2",
    "b18ba7a8"
  ],
  "lecture-ecriture:LE-A1-033-01": [
    "12887d3b",
    "9cbd6427"
  ],
  "lecture-ecriture:LE-A1-038-01": [
    "fb989cad",
    "881e60a"
  ],
  "lecture-ecriture:LE-A1-043-01": [
    "fd98d74c",
    "5c1bb5a6"
  ],
  "lecture-ecriture:LE-A1-048-01": [
    "a432b192",
    "588f061"
  ],
  "lecture-ecriture:LE-A2-005-01": [
    "8e7d742e",
    "aca8686f"
  ],
  "lecture-ecriture:LE-A2-015-01": [
    "43612fa6",
    "a1f0f2a0"
  ],
  "lecture-ecriture:LE-A2-020-01": [
    "de16daef",
    "7f2fa1f"
  ],
  "lecture-ecriture:LE-A2-025-01": [
    "c60a643e",
    "c363547e"
  ],
  "lecture-ecriture:LE-A2-030-01": [
    "aa117a88",
    "65eefc7"
  ],
  "lecture-ecriture:LE-A2-045-01": [
    "c7a6eb7b",
    "fa239ecb"
  ],
  "lecture-ecriture:LE-B1-015-01": [
    "592797f2",
    "2ea234a0"
  ],
  "lecture-ecriture:LE-B1-020-01": [
    "a05484f6",
    "f82a1f15"
  ],
  "lecture-ecriture:LE-B1-025-01": [
    "2f88da7d",
    "42a4ca82"
  ],
  "lecture-ecriture:LE-B1-035-01": [
    "19f15ccf",
    "4a9ffece"
  ],
  "lecture-ecriture:LE-B1-040-01": [
    "7ff3b8fe",
    "927e886d"
  ],
  "lecture-ecriture:LE-B1-045-01": [
    "f264db5",
    "5bfe65bd"
  ],
  "lecture-ecriture:LE-B2-060-01": [
    "93cfa91e",
    "48aa1323"
  ],
  "evaluations:EVAL-A1": [
    "a9b3dd45",
    "a35f1c72"
  ],
  "evaluations:EVAL-A2": [
    "664e840d",
    "cb3fce3a"
  ],
  "evaluations:EVAL-B2": [
    "30a45777",
    "e770ceba"
  ]
};
function allows(key,from,to){const p=pairs[key];return !!p&&p[0]===from&&p[1]===to;}
function legacy(key,sig){return pairs[key]?.[0]===sig;}
const api={allows,legacy};g.ItaliaAuditCompat=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
