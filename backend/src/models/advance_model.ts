import { DataTypes, Model } from "sequelize";
import sequelize from "../../database/database";

export type AdvanceStatus =
    | "REQUESTED"
    | "DISBURSED"
    | "REPAID"
    | "REPAYMENT_FAILED";

class Advance extends Model {
    public id!: number;
    public user_id!: number;
    public amount!: string;
    public status!: AdvanceStatus;
    public repayment_date!: string | null;
    public created_at!: Date;
}

Advance.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false
        },
        status: {
            type: DataTypes.ENUM(
                "REQUESTED",
                "DISBURSED",
                "REPAID",
                "REPAYMENT_FAILED"
            ),
            allowNull: false
        },
        repayment_date: {
            type: DataTypes.DATEONLY,
            allowNull: true
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false
        }
    },
    {
        tableName: "advances",
        sequelize,
        timestamps: false
    }
);

export default Advance;
