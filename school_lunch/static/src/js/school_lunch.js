/** @odoo-module **/

import {Component, onWillStart, proxy, useProps} from "@odoo/owl";
import {rpc} from "@web/core/network/rpc";
import {registry} from "@web/core/registry";

class LunchKids extends Component {
    setup() {
        this.classes = [];
        this.kids = proxy([]);
        onWillStart(async () => {
            await this.classChange();
        });
    }
    async classChange() {
        const el = document.getElementById("o-class-select");
        const result = await rpc("/school/classes_get", {class_id: el && el.value});
        this.classes = result.classes;
        this.kids.length = 0;
        for (var kid of result.kids) this.kids.push(kid);
    }
}
LunchKids.template = "school_lunch.lunch_kids_form";

class LunchMenu extends Component {
    toggleMenu() {
        const kid = this.props.kid.id;
        const isset = this.props.menu.kids.includes(kid);
        for (var meal of this.props.meals) {
            var index = meal.kids.indexOf(kid);
            if (index > -1) meal.kids.splice(index, 1);
        }
        if (!isset) this.props.menu.kids.push(kid);
    }
    props = useProps(["menu", "kid", "meals"]);
}
LunchMenu.template = "school_lunch.lunch_menu";

class LunchLine extends Component {
    props = useProps(["menu", "kids"]);
    static components = {LunchMenu};
}
LunchLine.template = "school_lunch.lunch_line";

class LunchMenuTable extends Component {
    props = useProps(["date"]);
    setup() {
        this.menus = proxy([]);
        this.dt_block = proxy([26]);
        this.dt_alert = proxy([20]);
        this.readonly = proxy([true]);
        onWillStart(() => this.orderPrepare());
    }
    async orderPrepare() {
        const result = await rpc("/school/order_prepare", {date: this.props.date});
        this.dt_block = result.dt_block;
        this.dt_alert = result.dt_alert;
        this.kids = result.kids;
        this.signin = result.signin;
        this.readonly = result.readonly;
        this.allergies = result.allergies;
        for (var menu of result.menus) {
            this.menus.push(menu);
        }
    }

    mealDisplay(menu, meal) {
        console.log(menu);
        return meal.kids.length;
    }

    unselectAllergy(ev) {
        const allergy = parseInt(ev.srcElement.dataset.allergy);
        for (var menu of this.menus) {
            for (var meal of menu.meals) {
                if (!allergy) meal.kids = [];

                for (var al of meal.allergies) {
                    if (al.id == allergy) meal.kids = [];
                }
            }
        }
    }

    async orderSet() {
        var orders = {};
        for (var menu of this.menus) {
            for (var meal of menu.meals) if (meal.kids.length) orders[meal.id] = meal.kids;
        }
        const result = await rpc("/school/order_set", {orders});
        if (result) window.location.href = "/shop/checkout?try_skip_step=true";
    }

    async selectMeal(ev) {
        const meal_type = ev.srcElement.dataset.meal;
        const meal_day = parseInt(ev.srcElement.dataset.day);

        for (var menu of this.menus) {
            if (meal_day && meal_day != menu.day_of_week) continue;
            for (var meal of menu.meals) {
                meal.kids.length = 0;
                if (meal.meal_type == meal_type) {
                    for (var kid of this.kids) {
                        if (!meal.kids_ordered.includes(kid.id)) meal.kids.push(kid.id);
                    }
                }
            }
        }
    }
    static components = {LunchLine};
}
LunchMenuTable.template = "school_lunch.lunch_table";

registry.category("public_components").add("school_lunch.LunchMenuTable", LunchMenuTable);
registry.category("public_components").add("school_lunch.LunchKids", LunchKids);
