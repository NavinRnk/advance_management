import { Model, DataTypes } from "sequelize";
import sequelize from "../../database/database";

class User extends Model {
    public id!: number;
    public name!: string;
    public subscription_active!: boolean;
}

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        subscription_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
    },
    {
        tableName: "users",
        sequelize,
        timestamps: false,
    }
);

export default User;