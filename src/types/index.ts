import type { Component } from 'vue'

export interface StatCard
{
	label: string
	value: string
	prefix?: Component
	change: number
	icon: Component
	trend: 'up' | 'down'
}

export interface SalesDataPoint
{
	day: string
	value: number
}

export interface CountrySale
{
	country: string
	percent: number
	color: string
}

export interface Purchase
{
	date: string
	purchaseNo: string
	product: string
	price: string
	status: 'Paid' | 'Pending' | 'Cancelled'
}


export interface ErrorResponse
{
	message: string;
	status: number;
	error<T> (): any;
}