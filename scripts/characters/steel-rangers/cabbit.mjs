import {CharacterBehaviour} from "./../character.mjs";
import * as Council from "../../behaviour/steel-rangers/council.mjs";

export default class extends CharacterBehaviour {
  get dialog() {
    return Council.isBanished() ? null : "steel-rangers/cabbit";
   }

  get textBubbles() {
    if (Council.isBanished())
      return [{ content: i18n.t("dialogs.steel-rangers/cabbit.banished-bubble"), duration: 4000, color: "red" }];
    return null;
  }
}
