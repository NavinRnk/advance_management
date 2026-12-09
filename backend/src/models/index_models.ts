import User from "./user_model";
import Deposit from "./deposit_model";
import Advance from "./advance_model";

User.hasMany(Deposit, { foreignKey: "user_id", onDelete: "CASCADE" });
Deposit.belongsTo(User, { foreignKey: "user_id" });

User.hasMany(Advance, { foreignKey: "user_id", onDelete: "CASCADE" });
Advance.belongsTo(User, { foreignKey: "user_id" });

export { User, Deposit, Advance };
