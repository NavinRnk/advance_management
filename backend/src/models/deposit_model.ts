import { Model, DataTypes } from "sequelize";
import sequelize from "../../database/database";

class Deposit extends Model {
    public id!: number;
    public user_id!: number;
    public deposit_date!: Date;
    public description!: string;
    public amount!: number;
}

Deposit.init(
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
        deposit_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
    },
    {
        tableName: "deposits",
        sequelize,
        timestamps: false,
    }
);

export default Deposit;