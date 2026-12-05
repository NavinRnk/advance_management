import { Model, DataTypes } from "sequelize";
import sequelize from "../../database/database";

class Advance extends Model {
    public id!: number;
    public user_id!: number;
    public amount!: number;
    public status!: string;
    public created_at!: Date;
}

Advance.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        status: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "REQUESTED",
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: "advances",
        sequelize,
        timestamps: false,
    }
);

export default Advance;