import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const forecastExam: ExamDef = {
  track: 'forecast',
  title: 'Time Series and Forecasting certification exam',
  summary:
    'Scenario and calculation questions at the level of the Institute of Business Forecasting & Planning’s CPF and ACPF exams, extended with this track’s machine-learning and decision practice: baselines and structure, error metrics and backtesting, exponential smoothing and ARIMA, lag features, leakage and global models, prediction intervals and anomalies, and turning forecasts into decisions.',
  certifications: [
    {
      name: 'Certified Professional Forecaster (CPF)',
      vendor: 'Institute of Business Forecasting & Planning (IBF)',
      url: 'https://ibf.org/business-analytics-certification',
      format:
        'Earned by passing three exams: demand planning, forecasting and S&OP fundamentals; data management and time series modelling (data treatment, model types, model selection, error metrics); and forecast reporting, stakeholder communication and new-product forecasting. Requires professional forecasting experience, or the CPF-C candidate route for newcomers.',
    },
    {
      name: 'Advanced Certified Professional Forecaster (ACPF)',
      vendor: 'Institute of Business Forecasting & Planning (IBF)',
      url: 'https://ibf.org/business-analytics-certification',
      format:
        'Three further exams after the CPF: advanced forecast modelling (regression, dummy variables, ARIMA and ARIMAX), forecasting technology and system implementation, and machine learning in demand planning.',
    },
  ],
  domains: [
    { id: 'foundations', title: 'Baselines, structure and stationarity', count: 16, maps: 'CPF exam 2: time series components, model types, data treatment' },
    { id: 'evaluation', title: 'Error metrics and backtesting', count: 16, maps: 'CPF exam 2: error metrics and model selection' },
    { id: 'classical', title: 'Exponential smoothing and ARIMA', count: 16, maps: 'CPF exam 2 and ACPF exam 4: smoothing, ARIMA / Box–Jenkins' },
    { id: 'ml', title: 'Lag features, leakage and global models', count: 16, maps: 'ACPF exams 4 and 6: regression with lags, machine learning in demand planning' },
    { id: 'uncertainty', title: 'Prediction intervals, quantiles and anomalies', count: 16, maps: 'Track content: interval coverage, pinball loss, robust anomaly detection' },
    { id: 'production', title: 'Decisions, hierarchies and monitoring', count: 12, maps: 'CPF exams 1 and 3: planning process, consensus forecasting, reporting; track content: newsvendor' },
    { id: 'practice', title: 'End-to-end forecasting judgment', count: 8, maps: 'Track capstone: horizon, leakage, validation, uncertainty and the decision together' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
